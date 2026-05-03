import Link from "next/link";
import { Suspense } from "react";
import type { Database } from "@/lib/supabase/types";
import { ReceiptCard } from "@/components/receipt/receipt-card";
import { StreakEndedModalGate } from "@/components/receipt/streak-ended-modal";

export type ReceiptRow = Database["public"]["Tables"]["receipts"]["Row"];

export type HomeReceiptRow = {
  receipt: ReceiptRow;
  consistency: number;
  currentStreak: number;
  bestStreak: number;
  last14Logged: number;
  last14Expected: number;
  streakUnit: "day" | "week";
};

export function HomeDashboard({
  profileName,
  memberNumber,
  profileConsistency,
  enriched,
  today
}: {
  profileName: string;
  memberNumber: number;
  profileConsistency: number;
  enriched: HomeReceiptRow[];
  today: string;
}) {
  const activeCount = enriched.length;
  const primary = enriched[0];
  const secondary = enriched.slice(1);
  const emptySlots = Math.max(0, 3 - activeCount);

  return (
    <div className="space-y-8 px-5 py-6">
      <Suspense fallback={null}>
        <StreakEndedModalGate />
      </Suspense>
      <header className="border-b border-line pb-6">
        <p className="text-xs uppercase tracking-ledger text-muted">Ledger</p>
        <h1 className="mt-2 text-3xl uppercase text-paper">{profileName}</h1>
        <p className="mt-2 text-xs uppercase tracking-ledger text-muted">
          Member #{memberNumber} · Consistency {profileConsistency}%
        </p>
        <p className="mt-1 text-xs text-muted">{today}</p>
      </header>

      <section className="space-y-4">
        <div className="flex items-center justify-between text-xs uppercase tracking-ledger text-muted">
          <span>Active receipts</span>
          <span>
            {activeCount} / 3
          </span>
        </div>
        {primary ? (
          <ReceiptCard
            href={`/receipts/${primary.receipt.id}`}
            id={primary.receipt.id}
            title={primary.receipt.title}
            streak={primary.currentStreak}
            best={primary.bestStreak}
            last14={`${primary.last14Logged}/${primary.last14Expected}`}
            streakUnit={primary.streakUnit}
            subtitle={primary.receipt.proof_required ? "Proof on log" : undefined}
          />
        ) : (
          <p className="border border-line p-4 text-sm text-bone">No active Receipts yet. Commit to something worth proving.</p>
        )}
        {secondary.map((row) => (
          <ReceiptCard
            href={`/receipts/${row.receipt.id}`}
            id={row.receipt.id}
            key={row.receipt.id}
            last14={`${row.last14Logged}/${row.last14Expected}`}
            streakUnit={row.streakUnit}
            streak={row.currentStreak}
            best={row.bestStreak}
            subtitle={row.receipt.proof_required ? "Proof on log" : undefined}
            title={row.receipt.title}
          />
        ))}
        {Array.from({ length: emptySlots }).map((_, i) => (
          <Link
            className="block border border-dashed border-line p-6 text-center text-xs uppercase tracking-ledger text-muted transition hover:border-paper hover:text-paper"
            href="/receipts/new"
            key={`empty-${i}`}
          >
            Open slot — create Receipt
          </Link>
        ))}
      </section>
    </div>
  );
}
