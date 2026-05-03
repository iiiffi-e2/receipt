import { addDays, formatISO, isAfter, parseISO, startOfWeek } from "date-fns";
import type { ReceiptSchedule } from "./types";

export function toDateKey(date: Date): string {
  return formatISO(date, { representation: "date" });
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
