import Link from "next/link";
import { Card } from "@/components/ui/card";

export function ReceiptCard({
  id,
  title,
  streak,
  best,
  last14,
  subtitle,
  href
}: {
  id: string;
  title: string;
  streak: number;
  best: number;
  last14: string;
  subtitle?: string;
  href: string;
}) {
  const code = `R-${id.replace(/-/g, "").slice(0, 6).toUpperCase()}`;
  return (
    <Link href={href}>
      <Card className="space-y-5 transition hover:border-paper">
        <div className="flex items-start justify-between">
          <h2 className="text-2xl uppercase text-paper">{title}</h2>
          <span className="text-xs text-muted">{code}</span>
        </div>
        <p className="text-5xl leading-none">
          {streak}
          <span className="ml-2 text-sm uppercase tracking-ledger text-muted">Day streak</span>
        </p>
        <div className="grid grid-cols-2 border-t border-line pt-4 text-sm text-bone">
          <p>Best: {best} days</p>
          <p className="text-right">Last 14 days: {last14}</p>
        </div>
        {subtitle ? <p className="text-xs uppercase tracking-ledger text-muted">{subtitle}</p> : null}
      </Card>
    </Link>
  );
}
