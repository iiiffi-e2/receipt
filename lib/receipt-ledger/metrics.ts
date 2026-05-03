import { addWeeks, endOfWeek, isAfter, max, parseISO, startOfWeek } from "date-fns";
import type { LedgerLog } from "./types";
import { toDateKey, weeklyProratedTarget } from "./dates";

export function calculateConsistencyScore(expectedDates: string[], logs: LedgerLog[]): number {
  if (expectedDates.length === 0) return 100;
  const loggedDates = new Set(logs.filter((log) => log.status === "logged").map((log) => log.logDate));
  const completed = expectedDates.filter((date) => loggedDates.has(date)).length;
  return Math.round((completed / expectedDates.length) * 100);
}

export function calculateStreaks(expectedDates: string[], logs: LedgerLog[]) {
  const logMap = new Map(logs.map((log) => [log.logDate, log.status]));
  let currentRun = 0;
  let bestStreak = 0;

  for (const date of expectedDates) {
    if (logMap.get(date) === "logged") {
      currentRun += 1;
      bestStreak = Math.max(bestStreak, currentRun);
    } else {
      currentRun = 0;
    }
  }

  return {
    currentStreak: currentRun,
    bestStreak
  };
}

function weekMondaysFromThrough(startDate: string, today: string): Date[] {
  let ws = startOfWeek(parseISO(startDate), { weekStartsOn: 1 });
  const last = startOfWeek(parseISO(today), { weekStartsOn: 1 });
  const out: Date[] = [];
  while (!isAfter(ws, last)) {
    out.push(ws);
    ws = addWeeks(ws, 1);
  }
  return out;
}

/** Each ISO week Monday from the week containing `rangeStart` through the week containing `rangeEnd`. */
function weekMondaysInInclusiveRange(rangeStart: string, rangeEnd: string): Date[] {
  let ws = startOfWeek(parseISO(rangeStart), { weekStartsOn: 1 });
  const last = startOfWeek(parseISO(rangeEnd), { weekStartsOn: 1 });
  const out: Date[] = [];
  while (!isAfter(ws, last)) {
    out.push(ws);
    ws = addWeeks(ws, 1);
  }
  return out;
}

function loggedCountInWeek(logs: LedgerLog[], receiptStartDate: string, weekMonday: Date): number {
  const weekEndSunday = endOfWeek(weekMonday, { weekStartsOn: 1 });
  const rangeStart = toDateKey(max([parseISO(receiptStartDate), weekMonday]));
  const rangeEnd = toDateKey(weekEndSunday);
  return logs.filter(
    (l) => l.status === "logged" && l.logDate >= rangeStart && l.logDate <= rangeEnd
  ).length;
}

/**
 * Streak for flexible weekly receipts: consecutive weeks that met the prorated target,
 * plus the current week once you have logged at least once (so the first log starts the streak).
 */
export function calculateWeeklyFlexibleStreaks(input: {
  startDate: string;
  today: string;
  frequencyTarget: number;
  logs: LedgerLog[];
}): { currentStreak: number; bestStreak: number } {
  const weekStarts = weekMondaysFromThrough(input.startDate, input.today);
  const currentWeekKey = toDateKey(startOfWeek(parseISO(input.today), { weekStartsOn: 1 }));

  let completedRun = 0;
  let bestStreak = 0;
  let currentStreak = 0;

  for (const ws of weekStarts) {
    const we = endOfWeek(ws, { weekStartsOn: 1 });
    const need = weeklyProratedTarget(ws, we, input.startDate, input.frequencyTarget);
    const isCurrent = toDateKey(ws) === currentWeekKey;
    const have = loggedCountInWeek(input.logs, input.startDate, ws);

    if (!isCurrent) {
      if (need === 0) {
        continue;
      }
      if (have >= need) {
        completedRun += 1;
        bestStreak = Math.max(bestStreak, completedRun);
      } else {
        completedRun = 0;
      }
    } else {
      if (need === 0) {
        currentStreak = completedRun;
      } else if (have >= need) {
        currentStreak = completedRun + 1;
      } else if (have >= 1) {
        currentStreak = completedRun + 1;
      } else {
        currentStreak = completedRun;
      }
      bestStreak = Math.max(bestStreak, currentStreak);
    }
  }

  return { currentStreak, bestStreak };
}

/** Share of ISO weeks (from receipt start through today) where the prorated weekly target was met. */
export function calculateWeeklyFlexibleConsistency(input: {
  startDate: string;
  today: string;
  frequencyTarget: number;
  logs: LedgerLog[];
}): number {
  const weekStarts = weekMondaysFromThrough(input.startDate, input.today);
  let met = 0;
  let total = 0;

  for (const ws of weekStarts) {
    const we = endOfWeek(ws, { weekStartsOn: 1 });
    const need = weeklyProratedTarget(ws, we, input.startDate, input.frequencyTarget);
    if (need === 0) {
      continue;
    }
    total += 1;
    const have = loggedCountInWeek(input.logs, input.startDate, ws);
    if (have >= need) {
      met += 1;
    }
  }

  return total === 0 ? 100 : Math.round((100 * met) / total);
}

/**
 * In the rolling window [last14RangeStart, today]: total logs vs sum of each touched week's
 * prorated target (flexible weekly model).
 */
export function calculateWeeklyFlexibleLast14(input: {
  receiptStartDate: string;
  last14RangeStart: string;
  today: string;
  frequencyTarget: number;
  logs: LedgerLog[];
}): { logged: number; expected: number } {
  const weekStarts = weekMondaysInInclusiveRange(input.last14RangeStart, input.today);
  let expected = 0;
  for (const ws of weekStarts) {
    const we = endOfWeek(ws, { weekStartsOn: 1 });
    expected += weeklyProratedTarget(ws, we, input.receiptStartDate, input.frequencyTarget);
  }

  const logged = input.logs.filter(
    (l) =>
      l.status === "logged" && l.logDate >= input.last14RangeStart && l.logDate <= input.today
  ).length;

  return { logged, expected };
}
