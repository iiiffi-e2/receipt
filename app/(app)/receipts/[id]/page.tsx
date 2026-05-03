import Link from "next/link";
import { notFound } from "next/navigation";
import { format, formatISO, max, parseISO, subDays } from "date-fns";
import { generateReceiptInsights } from "@/lib/ai/insights";
import { ReceiptDetail } from "@/components/receipt/receipt-detail";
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

      <ReceiptDetail
        canArchive={receipt.status === "active"}
        categoryLine={`${receipt.category} · ${receipt.frequency_type} · target ${receipt.frequency_target}`}
        historyDays={historyDays}
        insights={insights}
        proofPreviewUrl={proofPreview}
        receiptId={receipt.id}
        share={{
          codeLine,
          weekLine,
          ownerLine: `${profile?.name ?? "Member"} · Receipt ledger`
        }}
        statusLabel={receipt.status === "archived" ? "Archived" : "Active"}
        summary={summary}
        title={receipt.title}
      />

      <Link className="block text-center text-xs uppercase tracking-ledger text-muted hover:text-paper" href="/log">
        Log today
      </Link>
    </div>
  );
}
