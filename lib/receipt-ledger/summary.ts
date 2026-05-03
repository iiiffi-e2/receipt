import { formatISO, max, parseISO, subDays } from "date-fns";
import { getExpectedLogDates } from "./dates";
import {
  calculateConsistencyScore,
  calculateStreaks,
  calculateWeeklyFlexibleConsistency,
  calculateWeeklyFlexibleLast14,
  calculateWeeklyFlexibleStreaks
} from "./metrics";
import type { Database } from "@/lib/supabase/types";

type Freq = Database["public"]["Enums"]["frequency_type"];

export function summarizeReceiptLedger(input: {
  frequency_type: Freq;
  frequency_target: number;
  start_date: string;
  logs: { log_date: string; status: "logged" | "missed" }[];
  today: string;
}): {
  consistency: number;
  currentStreak: number;
  bestStreak: number;
  last14Logged: number;
  last14Expected: number;
  /** What the streak integers count: calendar days (daily) vs ISO weeks (weekly/custom). */
  streakUnit: "day" | "week";
} {
  const ledgerLogs = input.logs.map((l) => ({ logDate: l.log_date, status: l.status }));

  const isFlexibleWeek =
    input.frequency_type === "weekly" || input.frequency_type === "custom";

  const last14Start = formatISO(max([parseISO(input.start_date), subDays(parseISO(input.today), 13)]), {
    representation: "date"
  });

  let consistency: number;
  let currentStreak: number;
  let bestStreak: number;
  let last14Logged: number;
  let last14Expected: number;
  const streakUnit: "day" | "week" = isFlexibleWeek ? "week" : "day";

  if (isFlexibleWeek) {
    ({ currentStreak, bestStreak } = calculateWeeklyFlexibleStreaks({
      startDate: input.start_date,
      today: input.today,
      frequencyTarget: input.frequency_target,
      logs: ledgerLogs
    }));
    consistency = calculateWeeklyFlexibleConsistency({
      startDate: input.start_date,
      today: input.today,
      frequencyTarget: input.frequency_target,
      logs: ledgerLogs
    });
    const last14 = calculateWeeklyFlexibleLast14({
      receiptStartDate: input.start_date,
      last14RangeStart: last14Start,
      today: input.today,
      frequencyTarget: input.frequency_target,
      logs: ledgerLogs
    });
    last14Logged = last14.logged;
    last14Expected = last14.expected;
  } else {
    const expected = getExpectedLogDates({
      frequencyType: input.frequency_type,
      frequencyTarget: input.frequency_target,
      startDate: input.start_date,
      endDate: input.today
    });
    ({ currentStreak, bestStreak } = calculateStreaks(expected, ledgerLogs));
    consistency = calculateConsistencyScore(expected, ledgerLogs);
    const last14ExpectedDates = getExpectedLogDates({
      frequencyType: input.frequency_type,
      frequencyTarget: input.frequency_target,
      startDate: last14Start,
      endDate: input.today
    });
    const loggedSet = new Set(ledgerLogs.filter((l) => l.status === "logged").map((l) => l.logDate));
    last14Logged = last14ExpectedDates.filter((d) => loggedSet.has(d)).length;
    last14Expected = last14ExpectedDates.length;
  }

  return {
    consistency,
    currentStreak,
    bestStreak,
    last14Logged,
    last14Expected,
    streakUnit
  };
}
