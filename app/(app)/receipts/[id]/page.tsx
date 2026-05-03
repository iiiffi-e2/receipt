import Link from "next/link";
import { notFound } from "next/navigation";
import { format, formatISO, max, parseISO, subDays } from "date-fns";
import { archiveReceiptAction } from "@/lib/actions/receipt-actions";
import { generateReceiptInsights } from "@/lib/ai/insights";
import { AiInsightsPanel } from "@/components/ai/ai-insights-panel";
import { Button } from "@/components/ui/button";
import { HistoryGrid } from "@/components/receipt/history-grid";
import { ShareCard } from "@/components/receipt/share-card";
import { createClient } from "@/lib/supabase/server";
import { buildHistoryGrid } from "@/lib/receipt-ledger/history";
import { getExpectedLogDates } from "@/lib/receipt-ledger/dates";
import { summarizeReceiptLedger } from "@/lib/receipt-ledger/summary";
import type { LedgerLog } from "@/lib/receipt-ledger/types";

type ReceiptPageParams = Promise<{ id: string }>;

export default async function ReceiptDetailPage({ params }: { params: ReceiptPageParams }) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: receipt, error } = await supabase.from("receipts").select("*").eq("id", id).eq("user_id", user.id).single();

  if (error || !receipt) notFound();

  const today = formatISO(new Date(), { representation: "date" });

  const { data: logsRaw } = await supabase
    .from("receipt_logs")
    .select("*")
    .eq("receipt_id", receipt.id)
    .order("log_date", { ascending: true });

  const ledgerLogs: { log_date: string; status: "logged" | "missed" }[] =
    logsRaw?.map((l) => ({ log_date: l.log_date, status: l.status })) ?? [];

  const summary = summarizeReceiptLedger({
    frequency_type: receipt.frequency_type,
    frequency_target: receipt.frequency_target,
    start_date: receipt.start_date,
    logs: ledgerLogs,
    today
  });

  const forHistoryLedger: LedgerLog[] = logsRaw?.map((l) => ({ logDate: l.log_date, status: l.status })) ?? [];

  const windowStart = formatISO(subDays(parseISO(today), 29), { representation: "date" });
  const gridStart = formatISO(max([parseISO(receipt.start_date), parseISO(windowStart)]), { representation: "date" });
  const expectedForGrid = getExpectedLogDates({
    frequencyType: receipt.frequency_type,
    frequencyTarget: receipt.frequency_target,
    startDate: gridStart,
    endDate: today
  });

  const historyDays = buildHistoryGrid({
    expectedDates: expectedForGrid,
    logs: forHistoryLedger,
    startDate: windowStart,
    today,
    days: 30
  });

  const insights = await generateReceiptInsights({
    title: receipt.title,
    logs: forHistoryLedger
  });

  const { data: profile } = await supabase.from("profiles").select("name, member_number").eq("id", user.id).single();
  const codeLine = `No. ${profile?.member_number ?? "—"} · R-${receipt.id.replace(/-/g, "").slice(0, 6).toUpperCase()}`;
  const weekLine = `Week of ${format(parseISO(today), "MMM d, yyyy")}`;

  let proofPreview: string | null = null;
  const lastProof = [...(logsRaw ?? [])].reverse().find((l) => l.proof_url);
  if (lastProof?.proof_url) {
    if (/^https?:\/\//i.test(lastProof.proof_url)) {
      proofPreview = lastProof.proof_url;
    } else {
      const { data: signed } = await supabase.storage.from("proofs").createSignedUrl(lastProof.proof_url, 3600);
      proofPreview = signed?.signedUrl ?? null;
    }
  }

  return (
    <div className="space-y-8 px-5 py-6">
      <Link className="text-xs uppercase tracking-ledger text-muted hover:text-paper" href="/home">
        ← Home
      </Link>

      <header className="space-y-2 border-b border-line pb-6">
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-3xl uppercase text-paper">{receipt.title}</h1>
          <span className="text-xs text-muted">
            {receipt.status === "archived" ? "Archived" : "Active"}
          </span>
        </div>
        <p className="text-xs uppercase tracking-ledger text-muted">
          {receipt.category} · {receipt.frequency_type} · target {receipt.frequency_target}
        </p>
      </header>

      <section className="grid grid-cols-2 gap-3 text-sm text-bone">
        <p>Streak: {summary.currentStreak}</p>
        <p className="text-right">Best: {summary.bestStreak}</p>
        <p>Last 14: {summary.last14Logged}/{summary.last14Expected}</p>
        <p className="text-right">Consistency: {summary.consistency}%</p>
      </section>

      <section className="space-y-3">
        <p className="text-xs uppercase tracking-ledger text-muted">Last 30 days</p>
        <HistoryGrid days={historyDays} />
      </section>

      {proofPreview ? (
        <section className="space-y-2">
          <p className="text-xs uppercase tracking-ledger text-muted">Latest proof</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img alt="Receipt proof" className="max-h-80 w-full border border-line object-contain" src={proofPreview} />
        </section>
      ) : null}

      <AiInsightsPanel insights={insights} />

      <ShareCard
        bestStreak={`${summary.bestStreak} days`}
        codeLine={codeLine}
        consistency={`${summary.consistency}%`}
        currentStreak={`${summary.currentStreak} days`}
        last14={`${summary.last14Logged} / ${summary.last14Expected}`}
        ownerLine={`${profile?.name ?? "Member"} · Receipt ledger`}
        title={receipt.title}
        weekLine={weekLine}
      />

      {receipt.status === "active" ? (
        <form action={archiveReceiptAction} className="border border-danger/40 p-4">
          <input name="receiptId" type="hidden" value={receipt.id} />
          <p className="text-xs uppercase tracking-ledger text-muted">Archive frees a slot. Logs stay on record.</p>
          <Button
            className="mt-3 w-full border border-danger bg-transparent text-danger hover:bg-danger/10"
            type="submit"
          >
            Archive receipt
          </Button>
        </form>
      ) : null}

      <Link className="block text-center text-xs uppercase tracking-ledger text-muted hover:text-paper" href="/log">
        Log today
      </Link>
    </div>
  );
}
