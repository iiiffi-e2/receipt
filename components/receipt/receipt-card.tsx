import Link from "next/link";
import { Card } from "@/components/ui/card";

export function ReceiptCard({
  id,
  title,
  streak,
  best,
  last14,
  streakUnit,
  subtitle,
  href
}: {
  id: string;
  title: string;
  streak: number;
  best: number;
  last14: string;
  streakUnit: "day" | "week";
  subtitle?: string;
  href: string;
}) {
  const dayLabel = streakUnit === "day" ? "day" : "week";
  const daysLabel = streakUnit === "day" ? "days" : "weeks";
  const bestNoun = best === 1 ? dayLabel : daysLabel;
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
          <span className="ml-2 text-sm uppercase tracking-ledger text-muted">
            {dayLabel} streak
          </span>
        </p>
        <div className="grid grid-cols-2 border-t border-line pt-4 text-sm text-bone">
          <p>
            Best: {best} {bestNoun}
          </p>
          <p className="text-right">
            Last 14 days: {last14}
            {streakUnit === "week" ? (
              <span className="block text-[10px] font-normal normal-case tracking-normal text-muted">
                logs / weekly target
              </span>
            ) : null}
          </p>
        </div>
        {subtitle ? <p className="text-xs uppercase tracking-ledger text-muted">{subtitle}</p> : null}
      </Card>
    </Link>
  );
}
