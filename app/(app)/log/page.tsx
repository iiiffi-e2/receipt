import { formatISO } from "date-fns";
import { createClient } from "@/lib/supabase/server";
import { isReceiptLogDueToday } from "@/lib/receipt-ledger/dates";
import { summarizeReceiptLedger } from "@/lib/receipt-ledger/summary";
import { LogReceiptCard } from "@/components/receipt/log-receipt-card";

export default async function LogPage() {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) return null;

  const today = formatISO(new Date(), { representation: "date" });

  const { data: receipts } = await supabase
    .from("receipts")
    .select("*")
    .eq("user_id", user.id)
    .eq("status", "active")
    .order("created_at", { ascending: true });

  const ids = receipts?.map((r) => r.id) ?? [];
  const { data: allLogs } =
    ids.length > 0
      ? await supabase.from("receipt_logs").select("receipt_id, log_date, status").in("receipt_id", ids)
      : { data: [] as { receipt_id: string; log_date: string; status: "logged" | "missed" }[] };

  const logsByReceipt = new Map<string, { log_date: string; status: "logged" | "missed" }[]>();
  for (const log of allLogs ?? []) {
    const list = logsByReceipt.get(log.receipt_id) ?? [];
    list.push({ log_date: log.log_date, status: log.status });
    logsByReceipt.set(log.receipt_id, list);
  }

  const cards = (receipts ?? []).map((r) => {
    const logs = logsByReceipt.get(r.id) ?? [];
    const due = isReceiptLogDueToday({
      frequencyType: r.frequency_type,
      frequencyTarget: r.frequency_target,
      startDate: r.start_date,
      today,
      logs
    });
    const loggedToday = logs.some((l) => l.log_date === today && l.status === "logged");
    const { currentStreak, streakUnit } = summarizeReceiptLedger({
      frequency_type: r.frequency_type,
      frequency_target: r.frequency_target,
      start_date: r.start_date,
      logs,
      today
    });
    return { receipt: r, streak: currentStreak, streakUnit, due, loggedToday };
  });

  return (
    <div className="space-y-8 px-5 py-6">
      <header className="border-b border-line pb-6">
        <p className="text-xs uppercase tracking-ledger text-muted">Today</p>
        <h1 className="mt-2 text-3xl uppercase text-paper">Log</h1>
        <p className="mt-2 text-sm text-bone">{today}</p>
      </header>
      <div className="space-y-6">
        {cards.length === 0 ? (
          <p className="text-sm text-bone">No active Receipts. Create one first.</p>
        ) : (
          cards.map(({ receipt, streak, streakUnit, due, loggedToday }) => (
            <div key={receipt.id}>
              {!due ? (
                <p className="border border-line p-4 text-sm text-bone">
                  <span className="text-paper">{receipt.title}</span> — not expected today.
                </p>
              ) : loggedToday ? (
                <p className="border border-line p-4 text-sm text-bone">
                  <span className="text-paper">{receipt.title}</span> — logged for today.
                </p>
              ) : (
                <LogReceiptCard
                  proofRequired={receipt.proof_required}
                  receiptId={receipt.id}
                  streak={streak}
                  streakUnit={streakUnit}
                  title={receipt.title}
                  today={today}
                />
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
