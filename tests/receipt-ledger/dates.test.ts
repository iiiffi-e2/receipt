import { describe, expect, it } from "vitest";
import { getExpectedLogDates, isReceiptLogDueToday } from "@/lib/receipt-ledger/dates";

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

describe("isReceiptLogDueToday", () => {
  it("weekly: allows logging on Saturday when fewer than N logs this week", () => {
    expect(
      isReceiptLogDueToday({
        frequencyType: "weekly",
        frequencyTarget: 4,
        startDate: "2026-04-01",
        today: "2026-05-02",
        logs: []
      })
    ).toBe(true);
  });

  it("weekly: Saturday not due after N logs in the same ISO week", () => {
    expect(
      isReceiptLogDueToday({
        frequencyType: "weekly",
        frequencyTarget: 4,
        startDate: "2026-04-01",
        today: "2026-05-02",
        logs: [
          { log_date: "2026-04-27", status: "logged" },
          { log_date: "2026-04-28", status: "logged" },
          { log_date: "2026-04-29", status: "logged" },
          { log_date: "2026-04-30", status: "logged" }
        ]
      })
    ).toBe(false);
  });

  it("weekly: prorates target when the receipt starts late in the ISO week", () => {
    expect(
      isReceiptLogDueToday({
        frequencyType: "weekly",
        frequencyTarget: 4,
        startDate: "2026-05-10",
        today: "2026-05-10",
        logs: [{ log_date: "2026-05-10", status: "logged" }]
      })
    ).toBe(false);
  });
});
