import { describe, expect, it } from "vitest";
import { calculateConsistencyScore, calculateStreaks } from "@/lib/receipt-ledger/metrics";

const expectedDates = ["2026-04-01", "2026-04-02", "2026-04-03", "2026-04-04"];

describe("calculateConsistencyScore", () => {
  it("calculates completed expected logs as a percentage", () => {
    expect(
      calculateConsistencyScore(expectedDates, [
        { logDate: "2026-04-01", status: "logged" },
        { logDate: "2026-04-02", status: "missed" }
      ])
    ).toBe(25);
  });
});

describe("calculateStreaks", () => {
  it("calculates current and best streak", () => {
    expect(
      calculateStreaks(expectedDates, [
        { logDate: "2026-04-01", status: "logged" },
        { logDate: "2026-04-02", status: "logged" },
        { logDate: "2026-04-03", status: "missed" },
        { logDate: "2026-04-04", status: "logged" }
      ])
    ).toEqual({ currentStreak: 1, bestStreak: 2 });
  });
});
