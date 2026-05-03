export function ShareCard({
  codeLine,
  title,
  last14,
  currentStreak,
  bestStreak,
  consistency,
  weekLine,
  ownerLine
}: {
  codeLine: string;
  title: string;
  last14: string;
  currentStreak: string;
  bestStreak: string;
  consistency: string;
  weekLine: string;
  ownerLine: string;
}) {
  return (
    <section className="border border-paper bg-paper p-5 text-ink">
      <p className="text-xs uppercase tracking-ledger">Receipt</p>
      <p className="mt-2 text-xs uppercase tracking-ledger">{codeLine}</p>
      <h2 className="mt-8 text-3xl uppercase">{title}</h2>
      <div className="mt-8 space-y-2 text-sm uppercase tracking-ledger">
        <p>Last 14 Days: {last14}</p>
        <p>Current Streak: {currentStreak}</p>
        <p>Best Streak: {bestStreak}</p>
        <p>Consistency: {consistency}</p>
        <p>{weekLine}</p>
      </div>
      <p className="mt-8 text-xs uppercase tracking-ledger">{ownerLine}</p>
    </section>
  );
}
