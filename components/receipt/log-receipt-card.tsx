import { logReceiptAction } from "@/lib/actions/receipt-actions";
import { Button } from "@/components/ui/button";

export function LogReceiptCard({
  receiptId,
  title,
  streak,
  streakUnit,
  proofRequired,
  today
}: {
  receiptId: string;
  title: string;
  streak: number;
  streakUnit: "day" | "week";
  proofRequired: boolean;
  today: string;
}) {
  const streakNoun =
    streakUnit === "week" ? (streak === 1 ? "week" : "weeks") : streak === 1 ? "day" : "days";
  return (
    <form action={logReceiptAction} className="space-y-4 border border-line p-4" encType="multipart/form-data">
      <input name="receiptId" type="hidden" value={receiptId} />
      <input name="logDate" type="hidden" value={today} />
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl uppercase text-paper">{title}</h2>
          <p className="text-xs uppercase tracking-ledger text-muted">
            Streak · {streak} {streakNoun}
          </p>
        </div>
      </div>
      {proofRequired ? (
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-ledger text-muted">Proof (optional)</p>
          <input
            accept="image/*"
            className="w-full text-xs text-bone file:mr-3 file:border-0 file:bg-paper file:px-3 file:py-2 file:text-ink"
            name="proof"
            type="file"
          />
          <input
            className="w-full border border-line bg-transparent p-2 text-xs text-paper"
            name="proofUrl"
            placeholder="Or paste image URL"
            type="url"
          />
        </div>
      ) : null}
      <textarea className="w-full border border-line bg-transparent p-2 text-sm text-paper" name="note" placeholder="Note (optional)" rows={2} />
      <Button className="w-full" type="submit">
        Mark done
      </Button>
    </form>
  );
}
