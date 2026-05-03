import { describe, expect, it } from "vitest";
import { buildHistoryGrid } from "@/lib/receipt-ledger/history";

describe("buildHistoryGrid", () => {
  it("labels logged, missed, empty, and future days", () => {
    const result = buildHistoryGrid({
      expectedDates: ["2026-04-01", "2026-04-02", "2026-04-03"],
      logs: [
        { logDate: "2026-04-01", status: "logged" },
        { logDate: "2026-04-02", status: "missed" }
      ],
      startDate: "2026-04-01",
      today: "2026-04-03",
      days: 4
    });

    expect(result.map((day) => day.state)).toEqual(["logged", "missed", "empty", "future"]);
  });
});
