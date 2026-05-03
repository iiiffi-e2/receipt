export function AiInsightsPanel({ insights }: { insights: string[] }) {
  return (
    <section className="border border-line p-4">
      <p className="text-xs uppercase tracking-ledger text-muted">AI Insights</p>
      <div className="mt-4 space-y-3">
        {insights.map((insight) => (
          <p className="text-sm leading-6 text-bone" key={insight}>
            {insight}
          </p>
        ))}
      </div>
    </section>
  );
}
