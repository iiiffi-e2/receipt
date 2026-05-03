import { respectFeedEventAction } from "@/lib/actions/feed-actions";
import { Button } from "@/components/ui/button";

export function FeedEventCard({
  id,
  name,
  visibility,
  headline,
  respectCount
}: {
  id: string;
  name: string;
  visibility: string;
  headline: string;
  respectCount: number;
}) {
  return (
    <article className="border-b border-line py-5">
      <div className="flex items-center justify-between text-xs uppercase tracking-ledger text-muted">
        <span>
          {name} {visibility}
        </span>
      </div>
      <p className="mt-3 text-lg leading-snug text-paper">{headline}</p>
      <form action={respectFeedEventAction} className="mt-4">
        <input name="feedEventId" type="hidden" value={id} />
        <Button className="border-line bg-transparent text-xs uppercase tracking-ledger text-muted hover:bg-line/30" type="submit">
          Respect {respectCount}
        </Button>
      </form>
    </article>
  );
}
