import { describe, expect, it } from "vitest";
import {
  calculateWeeklyFlexibleConsistency,
  calculateWeeklyFlexibleLast14,
  calculateWeeklyFlexibleStreaks
} from "@/lib/receipt-ledger/metrics";

describe("calculateWeeklyFlexibleStreaks", () => {
  it("is 1 after the first log in the starting week (e.g. Saturday start)", () => {
    const { currentStreak, bestStreak } = calculateWeeklyFlexibleStreaks({
      startDate: "2026-05-02",
      today: "2026-05-02",
      frequencyTarget: 4,
      logs: [{ logDate: "2026-05-02", status: "logged" }]
    });
    expect(currentStreak).toBe(1);
    expect(bestStreak).toBe(1);
  });

  it("counts consecutive completed weeks plus an in-progress week with at least one log", () => {
    const { currentStreak } = calculateWeeklyFlexibleStreaks({
      startDate: "2026-04-01",
      today: "2026-05-08",
      frequencyTarget: 4,
      logs: [
        { logDate: "2026-04-27", status: "logged" },
        { logDate: "2026-04-28", status: "logged" },
        { logDate: "2026-04-29", status: "logged" },
        { logDate: "2026-04-30", status: "logged" },
        { logDate: "2026-05-05", status: "logged" }
      ]
    });
    expect(currentStreak).toBe(2);
  });

  it("resets when a past week did not meet the target", () => {
    const { currentStreak } = calculateWeeklyFlexibleStreaks({
      startDate: "2026-04-01",
      today: "2026-05-08",
      frequencyTarget: 4,
      logs: [
        { logDate: "2026-04-27", status: "logged" },
        { logDate: "2026-04-28", status: "logged" },
        { logDate: "2026-05-05", status: "logged" }
      ]
    });
    expect(currentStreak).toBe(1);
  });

  it("shows only completed weeks when the current week has no logs yet", () => {
    const { currentStreak } = calculateWeeklyFlexibleStreaks({
      startDate: "2026-04-01",
      today: "2026-05-06",
      frequencyTarget: 4,
      logs: [
        { logDate: "2026-04-27", status: "logged" },
        { logDate: "2026-04-28", status: "logged" },
        { logDate: "2026-04-29", status: "logged" },
        { logDate: "2026-04-30", status: "logged" }
      ]
    });
    expect(currentStreak).toBe(1);
  });
});

describe("calculateWeeklyFlexibleConsistency", () => {
  it("is the share of weeks that hit the prorated target", () => {
    expect(
      calculateWeeklyFlexibleConsistency({
        startDate: "2026-04-27",
        today: "2026-05-08",
        frequencyTarget: 4,
        logs: [
          { logDate: "2026-04-27", status: "logged" },
          { logDate: "2026-04-28", status: "logged" },
          { logDate: "2026-04-29", status: "logged" },
          { logDate: "2026-04-30", status: "logged" },
          { logDate: "2026-05-05", status: "logged" },
          { logDate: "2026-05-06", status: "logged" },
          { logDate: "2026-05-07", status: "logged" }
        ]
      })
    ).toBe(50);
  });
});

describe("calculateWeeklyFlexibleLast14", () => {
  it("sums weekly targets for ISO weeks touched by the window and counts logs in range", () => {
    const { logged, expected } = calculateWeeklyFlexibleLast14({
      receiptStartDate: "2026-04-01",
      last14RangeStart: "2026-04-20",
      today: "2026-05-03",
      frequencyTarget: 4,
      logs: [
        { logDate: "2026-04-22", status: "logged" },
        { logDate: "2026-04-28", status: "logged" },
        { logDate: "2026-05-02", status: "logged" }
      ]
    });
    expect(expected).toBe(8);
    expect(logged).toBe(3);
  });
});
