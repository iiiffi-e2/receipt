import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-ink px-5 py-8 text-paper">
      <section className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-md flex-col justify-between border border-line p-5">
        <div>
          <p className="text-xs uppercase tracking-ledger text-muted">Receipt</p>
          <h1 className="mt-8 text-5xl uppercase leading-[0.92] tracking-tight">
            {"Most people don't follow through. Receipt proves who does."}
          </h1>
        </div>

        <div className="space-y-3">
          <p className="text-sm leading-6 text-bone">
            A sober ledger for commitments, proof, and the people who still show up after the announcement.
          </p>
          <Link
            className="block border border-paper bg-paper p-4 text-center text-sm uppercase tracking-ledger text-ink"
            href="/auth"
          >
            Start your first receipt
          </Link>
          <Link className="block p-3 text-center text-xs uppercase tracking-ledger text-muted" href="/auth">
            I already have an account.
          </Link>
        </div>
      </section>
    </main>
  );
}
