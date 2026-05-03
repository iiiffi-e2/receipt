import { describe, expect, it } from "vitest";
import { getExpectedLogDates } from "@/lib/receipt-ledger/dates";

describe("getExpectedLogDates", () => {
  it("returns every date for a daily receipt", () => {
    expect(
      getExpectedLogDates({
        frequencyType: "daily",
        frequencyTarget: 1,
        startDate: "2026-04-01",
        endDate: "2026-04-04"
      })
    ).toEqual(["2026-04-01", "2026-04-02", "2026-04-03", "2026-04-04"]);
  });

  it("returns the first N dates of each week for weekly/custom frequency", () => {
    expect(
      getExpectedLogDates({
        frequencyType: "weekly",
        frequencyTarget: 3,
        startDate: "2026-04-01",
        endDate: "2026-04-05"
      })
    ).toEqual(["2026-04-01", "2026-04-02", "2026-04-03"]);
  });
});
