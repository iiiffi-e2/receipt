import { LedgerLabel } from "./label";

export function Stat({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div>
      <LedgerLabel>{label}</LedgerLabel>
      <p className="mt-1 text-4xl font-semibold leading-none">{value}</p>
      {detail ? <p className="mt-2 text-xs uppercase tracking-ledger text-muted">{detail}</p> : null}
    </div>
  );
}
