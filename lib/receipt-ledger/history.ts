import { addDays, parseISO } from "date-fns";
import { toDateKey } from "./dates";
import type { LedgerLog } from "./types";

export type HistoryDay = {
  date: string;
  state: "logged" | "missed" | "empty" | "future";
};

export function buildHistoryGrid(input: {
  expectedDates: string[];
  logs: LedgerLog[];
  /** First column of the grid (usually first day of the window). */
  startDate: string;
  today: string;
  days: number;
}): HistoryDay[] {
  const expected = new Set(input.expectedDates);
  const logMap = new Map(input.logs.map((log) => [log.logDate, log.status]));
  const start = parseISO(input.startDate);

  return Array.from({ length: input.days }, (_, index) => {
    const date = toDateKey(addDays(start, index));
    if (date > input.today) return { date, state: "future" };
    if (logMap.get(date) === "logged") return { date, state: "logged" };
    if (logMap.get(date) === "missed") return { date, state: "missed" };
    return { date, state: expected.has(date) ? "empty" : "future" };
  });
}
