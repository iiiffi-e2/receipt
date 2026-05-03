"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";

export function StreakEndedModalGate() {
  const sp = useSearchParams();
  const router = useRouter();
  if (sp.get("streakEnded") !== "1") return null;

  const days = Number(sp.get("days") ?? "21");
  const oldScore = Number(sp.get("old") ?? "92");
  const newScore = Number(sp.get("new") ?? "87");
  const notified = Number(sp.get("notified") ?? "4");
  const label = sp.get("receipt") ?? "Receipt";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/90 p-4 sm:items-center">
      <div className="w-full max-w-md border border-danger p-6 shadow-2xl">
        <p className="text-xs uppercase tracking-ledger text-muted">{label}</p>
        <p className="mt-2 text-xs uppercase tracking-ledger text-muted">Streak ended</p>
        <p className="mt-4 text-8xl font-semibold leading-none">{days}</p>
        <p className="mt-4 text-sm leading-6 text-bone">You missed yesterday. The streak is recorded as broken. This entry is permanent.</p>
        <div className="mt-6 grid grid-cols-2 gap-4 border-t border-line pt-4 text-xs uppercase tracking-ledger text-muted">
          <p>
            New consistency {oldScore}% -&gt; {newScore}%
          </p>
          <p>Notified {notified} friends</p>
        </div>
        <Button
          className="mt-6 w-full border border-paper bg-paper text-ink"
          onClick={() => router.replace("/home")}
          type="button"
        >
          Acknowledge
        </Button>
      </div>
    </div>
  );
}
