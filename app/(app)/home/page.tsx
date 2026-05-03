import { formatISO } from "date-fns";
import { HomeDashboard, type HomeReceiptRow } from "@/components/home/home-dashboard";
import { createClient } from "@/lib/supabase/server";
import { summarizeReceiptLedger } from "@/lib/receipt-ledger/summary";

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) return null;

  const today = formatISO(new Date(), { representation: "date" });

  const { data: profile } = await supabase.from("profiles").select("name, member_number").eq("id", user.id).single();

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

  const enriched: HomeReceiptRow[] = (receipts ?? []).map((r) => {
    const logs = logsByReceipt.get(r.id) ?? [];
    const summary = summarizeReceiptLedger({
      frequency_type: r.frequency_type,
      frequency_target: r.frequency_target,
      start_date: r.start_date,
      logs,
      today
    });
    return { receipt: r, ...summary };
  });

  const profileConsistency =
    enriched.length > 0 ? Math.round(enriched.reduce((a, b) => a + b.consistency, 0) / enriched.length) : 100;

  return (
    <HomeDashboard
      enriched={enriched}
      memberNumber={profile?.member_number ?? 0}
      profileConsistency={profileConsistency}
      profileName={profile?.name ?? "Member"}
      today={today}
    />
  );
}
