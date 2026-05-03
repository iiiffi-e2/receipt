export function ProfileSummary({
  name,
  memberNumber,
  activeCount,
  profileConsistency,
  totalLogged,
  totalMissed,
  email
}: {
  name: string;
  memberNumber: number;
  activeCount: number;
  profileConsistency: number;
  totalLogged: number;
  totalMissed: number;
  email: string;
}) {
  const padded = String(memberNumber).padStart(5, "0");

  return (
    <section className="space-y-6 border-b border-line pb-6">
      <div>
        <p className="text-xs uppercase tracking-ledger text-muted">Member No. {padded}</p>
        <h2 className="mt-2 text-3xl uppercase text-paper">{name}</h2>
        <p className="mt-1 text-xs uppercase tracking-ledger text-muted">{email}</p>
      </div>

      <div className="grid grid-cols-3 gap-4 border-y border-line py-5 text-center">
        <div>
          <p className="text-3xl text-paper">{profileConsistency}%</p>
          <p className="text-xs uppercase tracking-ledger text-muted">Consistency</p>
        </div>
        <div>
          <p className="text-3xl text-paper">{totalLogged}</p>
          <p className="text-xs uppercase tracking-ledger text-muted">Logged</p>
        </div>
        <div>
          <p className="text-3xl text-paper">{totalMissed}</p>
          <p className="text-xs uppercase tracking-ledger text-muted">Missed</p>
        </div>
      </div>

      <p className="text-xs uppercase tracking-ledger text-muted">
        Active receipts — {activeCount} / 3
      </p>
    </section>
  );
}
