import Link from "next/link";
import { formatISO } from "date-fns";
import { createClient } from "@/lib/supabase/server";
import { FriendRequestForm } from "@/components/profile/friend-request-form";
import { summarizeReceiptLedger } from "@/lib/receipt-ledger/summary";

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) return null;

  const today = formatISO(new Date(), { representation: "date" });

  const { data: profile } = await supabase.from("profiles").select("name, email, member_number").eq("id", user.id).single();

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

  const { data: friendships } = await supabase
    .from("friendships")
    .select("requester_id, recipient_id, status")
    .or(`requester_id.eq.${user.id},recipient_id.eq.${user.id}`);

  const pendingIn = (friendships ?? []).filter((f) => f.status === "pending" && f.recipient_id === user.id).length;
  const pendingOut = (friendships ?? []).filter((f) => f.status === "pending" && f.requester_id === user.id).length;
  const accepted = (friendships ?? []).filter((f) => f.status === "accepted").length;

  return (
    <div className="space-y-8 px-5 py-6">
      <header className="border-b border-line pb-6">
        <h1 className="text-3xl uppercase text-paper">Profile</h1>
        <p className="mt-2 text-2xl text-paper">{profile?.name}</p>
        <p className="text-xs uppercase tracking-ledger text-muted">
          #{profile?.member_number} · {profile?.email}
        </p>
      </header>

      <section className="grid grid-cols-3 gap-3 border border-line p-4 text-center text-xs uppercase tracking-ledger">
        <div>
          <p className="text-2xl text-paper">{accepted}</p>
          <p className="text-muted">Friends</p>
        </div>
        <div>
          <p className="text-2xl text-paper">{pendingIn + pendingOut}</p>
          <p className="text-muted">Pending</p>
        </div>
        <div>
          <p className="text-2xl text-paper">{receipts?.length ?? 0}</p>
          <p className="text-muted">Active</p>
        </div>
      </section>

      <FriendRequestForm />

      <section className="space-y-3">
        <p className="text-xs uppercase tracking-ledger text-muted">Your Receipts</p>
        {(receipts ?? []).length === 0 ? (
          <p className="text-sm text-bone">No active Receipts.</p>
        ) : (
          <ul className="space-y-2">
            {(receipts ?? []).map((r) => {
              const logs = logsByReceipt.get(r.id) ?? [];
              const { consistency, currentStreak } = summarizeReceiptLedger({
                frequency_type: r.frequency_type,
                frequency_target: r.frequency_target,
                start_date: r.start_date,
                logs,
                today
              });
              return (
                <li key={r.id}>
                  <Link
                    className="flex justify-between border border-line p-3 text-sm transition hover:border-paper"
                    href={`/receipts/${r.id}`}
                  >
                    <span className="text-paper">{r.title}</span>
                    <span className="text-muted">
                      {currentStreak}d · {consistency}%
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        <Link className="block text-center text-xs uppercase tracking-ledger text-muted hover:text-paper" href="/receipts/new">
          New Receipt
        </Link>
      </section>
    </div>
  );
}
