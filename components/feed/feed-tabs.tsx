import Link from "next/link";

export function FeedTabs({ active }: { active: "all" | "friends" | "missed" }) {
  return (
    <div className="grid grid-cols-3 border-y border-line text-center text-xs uppercase tracking-ledger text-muted">
      {(["all", "friends", "missed"] as const).map((tab) => (
        <Link
          className={active === tab ? "border-b-2 border-paper p-3 text-paper" : "p-3 transition hover:text-paper"}
          href={`/feed?tab=${tab}`}
          key={tab}
          prefetch={false}
        >
          {tab}
        </Link>
      ))}
    </div>
  );
}
