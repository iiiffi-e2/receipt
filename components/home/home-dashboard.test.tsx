import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
  useSearchParams: () => ({
    get: () => null
  })
}));

import { HomeDashboard, type HomeReceiptRow, type ReceiptRow } from "./home-dashboard";

function mockReceipt(overrides: Partial<ReceiptRow> = {}): ReceiptRow {
  return {
    id: "00000000-0000-4000-8000-000000000001",
    user_id: "00000000-0000-4000-8000-000000000002",
    title: "RUN",
    category: "health",
    frequency_type: "daily",
    frequency_target: 1,
    visibility: "private",
    stake_notify_friends: false,
    stake_money_amount: null,
    proof_required: false,
    status: "active",
    start_date: "2026-01-01",
    created_at: "2026-01-01T00:00:00Z",
    ...overrides
  };
}

describe("HomeDashboard", () => {
  it("shows member name and active slot count", () => {
    const enriched: HomeReceiptRow[] = [
      {
        receipt: mockReceipt(),
        consistency: 90,
        currentStreak: 5,
        bestStreak: 10,
        last14Logged: 12,
        last14Expected: 14,
        streakUnit: "day"
      }
    ];
    render(
      <HomeDashboard
        enriched={enriched}
        memberNumber={42}
        profileConsistency={90}
        profileName="Alex"
        today="2026-05-02"
      />
    );

    expect(screen.getByRole("heading", { name: "Alex" })).toBeInTheDocument();
    expect(screen.getByText("1 / 3")).toBeInTheDocument();
  });
});
