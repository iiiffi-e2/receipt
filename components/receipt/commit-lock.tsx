import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { LedgerLabel } from "@/components/ui/label";

export function CommitLock({
  title,
  frequencyLabel,
  visibility,
  onBack,
  submitDisabled
}: {
  title: string;
  frequencyLabel: string;
  visibility: string;
  onBack: () => void;
  submitDisabled?: boolean;
}) {
  return (
    <Card className="space-y-6">
      <LedgerLabel>Commit Lock</LedgerLabel>
      <p className="text-xl leading-8 text-bone">
        You are committing to: <span className="font-semibold uppercase text-paper">{title}</span>, {frequencyLabel},{" "}
        Visibility: <span className="uppercase">{visibility}</span>. Once started, this record becomes part of your ledger.
      </p>
      <div className="grid grid-cols-2 gap-3">
        <button
          className="border border-line px-4 py-3 text-xs uppercase tracking-ledger text-muted transition hover:border-paper hover:text-paper"
          type="button"
          onClick={onBack}
        >
          Revise
        </button>
        <Button disabled={submitDisabled} type="submit">
          Confirm Commitment
        </Button>
      </div>
    </Card>
  );
}
