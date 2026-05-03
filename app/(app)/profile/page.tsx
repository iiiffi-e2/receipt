import Link from "next/link";
import { formatISO } from "date-fns";
import { createClient } from "@/lib/supabase/server";
import { FriendInbox } from "@/components/profile/friend-inbox";
import { FriendRequestForm } from "@/components/profile/friend-request-form";
import { ProfileSummary } from "@/components/profile/profile-summary";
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

  const enriched = (receipts ?? []).map((r) => {
    const logs = logsByReceipt.get(r.id) ?? [];
    return summarizeReceiptLedger({
      frequency_type: r.frequency_type,
      frequency_target: r.frequency_target,
      start_date: r.start_date,
      logs,
      today
    });
  });

  const profileConsistency =
    enriched.length > 0 ? Math.round(enriched.reduce((a, b) => a + b.consistency, 0) / enriched.length) : 100;

  const totalLogged = (allLogs ?? []).filter((l) => l.status === "logged").length;
  const totalMissed = (allLogs ?? []).filter((l) => l.status === "missed").length;

  const { data: friendships } = await supabase
    .from("friendships")
    .select("id, requester_id, recipient_id, status")
    .or(`requester_id.eq.${user.id},recipient_id.eq.${user.id}`);

  const pendingIncoming = (friendships ?? []).filter((f) => f.status === "pending" && f.recipient_id === user.id);
  const pendingOutgoing = (friendships ?? []).filter((f) => f.status === "pending" && f.requester_id === user.id);
  const accepted = (friendships ?? []).filter((f) => f.status === "accepted").length;
  const nameIds = [
    ...new Set([
      ...pendingIncoming.map((f) => f.requester_id),
      ...pendingOutgoing.map((f) => f.recipient_id)
    ])
  ];

  const { data: publicNames } =
    nameIds.length > 0
      ? await supabase.from("public_profiles").select("id, name").in("id", nameIds)
      : { data: [] as { id: string; name: string }[] };

  const nameById = new Map((publicNames ?? []).map((p) => [p.id, p.name]));

  const incoming = pendingIncoming.map((f) => ({
    id: f.id,
    requester_id: f.requester_id,
    recipient_id: f.recipient_id,
    requesterName: nameById.get(f.requester_id)
  }));

  const outgoing = pendingOutgoing.map((f) => ({
    id: f.id,
    requester_id: f.requester_id,
    recipient_id: f.recipient_id,
    recipientName: nameById.get(f.recipient_id)
  }));

  return (
    <div className="space-y-8 px-5 py-6">
      <header className="border-b border-line pb-4">
        <h1 className="text-3xl uppercase text-paper">Profile</h1>
      </header>

      <ProfileSummary
        activeCount={receipts?.length ?? 0}
        email={profile?.email ?? ""}
        memberNumber={profile?.member_number ?? 0}
        name={profile?.name ?? "Member"}
        profileConsistency={profileConsistency}
        totalLogged={totalLogged}
        totalMissed={totalMissed}
      />

      <section className="grid grid-cols-3 gap-3 border border-line p-4 text-center text-xs uppercase tracking-ledger">
        <div>
          <p className="text-2xl text-paper">{accepted}</p>
          <p className="text-muted">Friends</p>
        </div>
        <div>
          <p className="text-2xl text-paper">{pendingIncoming.length + pendingOutgoing.length}</p>
          <p className="text-muted">Pending</p>
        </div>
        <div>
          <p className="text-2xl text-paper">{receipts?.length ?? 0}</p>
          <p className="text-muted">Active</p>
        </div>
      </section>

      <FriendInbox incoming={incoming} outgoing={outgoing} />

      <FriendRequestForm />

      <section className="space-y-3">
        <p className="text-xs uppercase tracking-ledger text-muted">Your Receipts</p>
        {(receipts ?? []).length === 0 ? (
          <p className="text-sm text-bone">No active Receipts.</p>
        ) : (
          <ul className="space-y-2">
            {(receipts ?? []).map((r) => {
              const logs = logsByReceipt.get(r.id) ?? [];
              const { consistency, currentStreak, streakUnit } = summarizeReceiptLedger({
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
                      {currentStreak}
                      {streakUnit === "week" ? "wk" : "d"} · {consistency}%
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
