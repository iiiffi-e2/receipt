import { formatISO, max, parseISO, subDays } from "date-fns";
import { getExpectedLogDates } from "./dates";
import { calculateConsistencyScore, calculateStreaks } from "./metrics";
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
} {
  const expected = getExpectedLogDates({
    frequencyType: input.frequency_type,
    frequencyTarget: input.frequency_target,
    startDate: input.start_date,
    endDate: input.today
  });

  const ledgerLogs = input.logs.map((l) => ({ logDate: l.log_date, status: l.status }));

  const consistency = calculateConsistencyScore(expected, ledgerLogs);
  const { currentStreak, bestStreak } = calculateStreaks(expected, ledgerLogs);

  const last14Start = formatISO(max([parseISO(input.start_date), subDays(parseISO(input.today), 13)]), {
    representation: "date"
  });
  const last14ExpectedDates = getExpectedLogDates({
    frequencyType: input.frequency_type,
    frequencyTarget: input.frequency_target,
    startDate: last14Start,
    endDate: input.today
  });
  const loggedSet = new Set(ledgerLogs.filter((l) => l.status === "logged").map((l) => l.logDate));
  const last14Logged = last14ExpectedDates.filter((d) => loggedSet.has(d)).length;

  return {
    consistency,
    currentStreak,
    bestStreak,
    last14Logged,
    last14Expected: last14ExpectedDates.length
  };
}
