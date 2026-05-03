import type { HistoryDay } from "@/lib/receipt-ledger/history";
import { archiveReceiptAction } from "@/lib/actions/receipt-actions";
import { AiInsightsPanel } from "@/components/ai/ai-insights-panel";
import { Button } from "@/components/ui/button";
import { HistoryGrid } from "@/components/receipt/history-grid";
import { ShareCard } from "@/components/receipt/share-card";

function streakNoun(count: number, streakUnit: "day" | "week"): string {
  if (streakUnit === "week") {
    return count === 1 ? "week" : "weeks";
  }
  return count === 1 ? "day" : "days";
}

export function ReceiptDetail({
  title,
  categoryLine,
  statusLabel,
  summary,
  historyDays,
  proofPreviewUrl,
  insights,
  share,
  receiptId,
  canArchive
}: {
  title: string;
  categoryLine: string;
  statusLabel: string;
  summary: {
    currentStreak: number;
    bestStreak: number;
    last14Logged: number;
    last14Expected: number;
    consistency: number;
    streakUnit: "day" | "week";
  };
  historyDays: HistoryDay[];
  proofPreviewUrl: string | null;
  insights: string[];
  share: {
    codeLine: string;
    weekLine: string;
    ownerLine: string;
  };
  receiptId: string;
  canArchive: boolean;
}) {
  return (
    <div className="space-y-8">
      <header className="space-y-2 border-b border-line pb-6">
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-3xl uppercase text-paper">{title}</h1>
          <span className="text-xs text-muted">{statusLabel}</span>
        </div>
        <p className="text-xs uppercase tracking-ledger text-muted">{categoryLine}</p>
      </header>

      <section className="grid grid-cols-2 gap-3 text-sm text-bone">
        <p>
          Streak: {summary.currentStreak} {streakNoun(summary.currentStreak, summary.streakUnit)}
        </p>
        <p className="text-right">
          Best: {summary.bestStreak} {streakNoun(summary.bestStreak, summary.streakUnit)}
        </p>
        <p>
          Last 14: {summary.last14Logged}/{summary.last14Expected}
          {summary.streakUnit === "week" ? (
            <span className="mt-1 block text-xs text-muted">logs · weekly quota (window)</span>
          ) : null}
        </p>
        <p className="text-right">Consistency: {summary.consistency}%</p>
      </section>

      <section className="space-y-3">
        <p className="text-xs uppercase tracking-ledger text-muted">Last 30 days</p>
        <HistoryGrid days={historyDays} />
      </section>

      {proofPreviewUrl ? (
        <section className="space-y-2">
          <p className="text-xs uppercase tracking-ledger text-muted">Latest proof</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            alt="Receipt proof"
            className="max-h-80 w-full border border-line object-contain"
            src={proofPreviewUrl}
          />
        </section>
      ) : null}

      <AiInsightsPanel insights={insights} />

      <ShareCard
        bestStreak={`${summary.bestStreak} ${streakNoun(summary.bestStreak, summary.streakUnit)}`}
        codeLine={share.codeLine}
        consistency={`${summary.consistency}%`}
        currentStreak={`${summary.currentStreak} ${streakNoun(summary.currentStreak, summary.streakUnit)}`}
        last14={`${summary.last14Logged} / ${summary.last14Expected}`}
        ownerLine={share.ownerLine}
        title={title}
        weekLine={share.weekLine}
      />

      {canArchive ? (
        <form action={archiveReceiptAction} className="border border-danger/40 p-4">
          <input name="receiptId" type="hidden" value={receiptId} />
          <p className="text-xs uppercase tracking-ledger text-muted">Archive frees a slot. Logs stay on record.</p>
          <Button
            className="mt-3 w-full border border-danger bg-transparent text-danger hover:bg-danger/10"
            type="submit"
          >
            Archive receipt
          </Button>
        </form>
      ) : null}
    </div>
  );
}
