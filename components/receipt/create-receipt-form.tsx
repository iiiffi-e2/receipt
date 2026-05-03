"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createReceiptAction, type ActionResult } from "@/lib/actions/receipt-actions";
import { CommitLock } from "./commit-lock";

export function CreateReceiptForm({ activeCount }: { activeCount: number }) {
  const router = useRouter();
  const [step, setStep] = useState<"form" | "lock">("form");
  const [draft, setDraft] = useState({
    title: "",
    category: "",
    frequencyType: "daily",
    frequencyTarget: "1",
    visibility: "private",
    stakeNotifyFriends: false,
    proofRequired: false
  });

  const [result, formAction, isPending] = useActionState(
    async (_: ActionResult | null, formData: FormData): Promise<ActionResult> => createReceiptAction(formData),
    null
  );

  useEffect(() => {
    if (result?.ok) {
      router.push("/home");
      router.refresh();
    }
  }, [result, router]);

  if (activeCount >= 3) {
    return (
      <p className="border border-line p-4 text-sm text-bone">
        All 3 active Receipt slots are filled. Archive one before starting another.
      </p>
    );
  }

  const freqLabel =
    draft.frequencyType === "daily"
      ? "Daily"
      : `${draft.frequencyTarget}\u00d7 ${draft.frequencyType === "weekly" ? "weekly" : "custom"}`;

  if (step === "lock") {
    return (
      <form action={formAction} className="space-y-6">
        <input name="title" type="hidden" value={draft.title} />
        <input name="category" type="hidden" value={draft.category} />
        <input name="frequencyType" type="hidden" value={draft.frequencyType} />
        <input name="frequencyTarget" type="hidden" value={draft.frequencyTarget} />
        <input name="visibility" type="hidden" value={draft.visibility} />
        {draft.stakeNotifyFriends ? <input name="stakeNotifyFriends" type="hidden" value="on" /> : null}
        {draft.proofRequired ? <input name="proofRequired" type="hidden" value="on" /> : null}
        <CommitLock
          frequencyLabel={freqLabel}
          submitDisabled={isPending}
          title={draft.title.trim().toUpperCase() || "—"}
          visibility={draft.visibility}
          onBack={() => setStep("form")}
        />
        {result && !result.ok ? <p className="mt-4 text-sm text-danger">{result.error}</p> : null}
      </form>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between text-xs uppercase tracking-ledger text-muted">
        <span>New Receipt</span>
        <span>
          {activeCount + 1} / 3
        </span>
      </div>

      <label className="block space-y-2">
        <span className="text-xs uppercase tracking-ledger text-muted">01 Commitment</span>
        <input
          className="w-full border border-line bg-transparent p-3 text-paper"
          name="title"
          onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
          required
          value={draft.title}
        />
      </label>

      <label className="block space-y-2">
        <span className="text-xs uppercase tracking-ledger text-muted">Category</span>
        <input
          className="w-full border border-line bg-transparent p-3 text-paper"
          name="category"
          onChange={(e) => setDraft((d) => ({ ...d, category: e.target.value }))}
          required
          value={draft.category}
        />
      </label>

      <div className="space-y-2">
        <span className="text-xs uppercase tracking-ledger text-muted">02 Frequency</span>
        <select
          className="w-full border border-line bg-ink p-3 text-paper"
          onChange={(e) => setDraft((d) => ({ ...d, frequencyType: e.target.value }))}
          value={draft.frequencyType}
        >
          <option value="daily">Daily</option>
          <option value="weekly">Weekly</option>
          <option value="custom">Custom</option>
        </select>
        {draft.frequencyType !== "daily" ? (
          <label className="flex items-center gap-2 text-xs text-bone">
            <span>Target / week</span>
            <input
              className="w-20 border border-line bg-transparent p-2 text-paper"
              max={7}
              min={1}
              onChange={(e) => setDraft((d) => ({ ...d, frequencyTarget: e.target.value }))}
              type="number"
              value={draft.frequencyTarget}
            />
          </label>
        ) : null}
      </div>

      <div className="space-y-2">
        <span className="text-xs uppercase tracking-ledger text-muted">03 Visibility</span>
        <select
          className="w-full border border-line bg-ink p-3 text-paper"
          onChange={(e) => setDraft((d) => ({ ...d, visibility: e.target.value }))}
          value={draft.visibility}
        >
          <option value="private">Private</option>
          <option value="friends">Friends</option>
          <option value="public">Public</option>
        </select>
      </div>

      <LedgerStakes
        proofRequired={draft.proofRequired}
        stakeNotifyFriends={draft.stakeNotifyFriends}
        onProof={(v) => setDraft((d) => ({ ...d, proofRequired: v }))}
        onStakeFriends={(v) => setDraft((d) => ({ ...d, stakeNotifyFriends: v }))}
      />

      <button
        className="w-full border border-paper bg-paper p-3 text-xs uppercase tracking-ledger text-ink"
        onClick={() => setStep("lock")}
        type="button"
      >
        Continue to Commit Lock
      </button>
    </div>
  );
}

function LedgerStakes({
  stakeNotifyFriends,
  proofRequired,
  onStakeFriends,
  onProof
}: {
  stakeNotifyFriends: boolean;
  proofRequired: boolean;
  onStakeFriends: (v: boolean) => void;
  onProof: (v: boolean) => void;
}) {
  return (
    <div className="space-y-3 border border-line p-4">
      <p className="text-xs uppercase tracking-ledger text-muted">04 Stakes - Optional</p>
      <label className="flex items-center justify-between gap-3 text-sm text-bone">
        Notify friends if I miss
        <input
          checked={stakeNotifyFriends}
          onChange={(e) => onStakeFriends(e.target.checked)}
          type="checkbox"
        />
      </label>
      <label className="flex items-center justify-between gap-3 text-sm text-bone">
        Photo proof requested
        <input checked={proofRequired} onChange={(e) => onProof(e.target.checked)} type="checkbox" />
      </label>
      <div className="border border-dashed border-line p-3 text-xs text-muted">Charge me $5 per miss - coming later</div>
    </div>
  );
}
