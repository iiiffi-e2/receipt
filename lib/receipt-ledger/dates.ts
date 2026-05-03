import {
  addDays,
  differenceInCalendarDays,
  endOfWeek,
  formatISO,
  isAfter,
  isBefore,
  max,
  parseISO,
  startOfWeek
} from "date-fns";
import type { FrequencyType, ReceiptSchedule } from "./types";

export function toDateKey(date: Date): string {
  return formatISO(date, { representation: "date" });
}

/** Logs owed for a receipt in this ISO week (Mon–Sun), capped when the receipt starts mid-week. */
export function weeklyProratedTarget(
  weekStartMonday: Date,
  weekEndSunday: Date,
  receiptStartDate: string,
  frequencyTarget: number
): number {
  const effectiveStart = max([parseISO(receiptStartDate), weekStartMonday]);
  if (isAfter(effectiveStart, weekEndSunday)) {
    return 0;
  }
  const slots = differenceInCalendarDays(weekEndSunday, effectiveStart) + 1;
  return Math.min(frequencyTarget, slots);
}

export function countLoggedInDateRange(
  logs: { log_date: string; status: string }[],
  rangeStart: string,
  rangeEnd: string
): number {
  return logs.filter(
    (l) => l.status === "logged" && l.log_date >= rangeStart && l.log_date <= rangeEnd
  ).length;
}

/** Expected log calendar dates for a receipt between startDate and endDate (inclusive). */
export function getExpectedLogDates(schedule: ReceiptSchedule): string[] {
  const start = parseISO(schedule.startDate);
  const end = parseISO(schedule.endDate);
  const dates: string[] = [];

  if (schedule.frequencyType === "daily") {
    for (let cursor = start; !isAfter(cursor, end); cursor = addDays(cursor, 1)) {
      dates.push(toDateKey(cursor));
    }
    return dates;
  }

  const weeklyCounts = new Map<string, number>();
  for (let cursor = start; !isAfter(cursor, end); cursor = addDays(cursor, 1)) {
    const weekKey = toDateKey(startOfWeek(cursor, { weekStartsOn: 1 }));
    const count = weeklyCounts.get(weekKey) ?? 0;
    if (count < schedule.frequencyTarget) {
      dates.push(toDateKey(cursor));
      weeklyCounts.set(weekKey, count + 1);
    }
  }

  return dates;
}

/**
 * Whether the user should see "log today" for this receipt.
 * Weekly targets are flexible: any day in the ISO week (Mon–Sun) counts toward the
 * target until the cap is reached. (Ledger metrics still use {@link getExpectedLogDates}.)
 */
export function isReceiptLogDueToday(params: {
  frequencyType: FrequencyType;
  frequencyTarget: number;
  startDate: string;
  today: string;
  logs: { log_date: string; status: "logged" | "missed" }[];
}): boolean {
  const todayDate = parseISO(params.today);
  if (isBefore(todayDate, parseISO(params.startDate))) {
    return false;
  }

  if (params.frequencyType === "daily") {
    const expected = getExpectedLogDates({
      frequencyType: "daily",
      frequencyTarget: params.frequencyTarget,
      startDate: params.startDate,
      endDate: params.today
    });
    return expected.includes(params.today);
  }

  if (params.frequencyType === "weekly") {
    const weekStart = startOfWeek(todayDate, { weekStartsOn: 1 });
    const weekEnd = endOfWeek(todayDate, { weekStartsOn: 1 });
    const targetThisWeek = weeklyProratedTarget(weekStart, weekEnd, params.startDate, params.frequencyTarget);
    if (targetThisWeek === 0) {
      return false;
    }
    const effectiveStart = max([parseISO(params.startDate), weekStart]);
    const loggedThisWeek = countLoggedInDateRange(
      params.logs,
      toDateKey(effectiveStart),
      toDateKey(weekEnd)
    );

    return loggedThisWeek < targetThisWeek;
  }

  const expected = getExpectedLogDates({
    frequencyType: params.frequencyType,
    frequencyTarget: params.frequencyTarget,
    startDate: params.startDate,
    endDate: params.today
  });
  return expected.includes(params.today);
}
