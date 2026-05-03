import type { LedgerLog } from "./types";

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
