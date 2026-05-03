import { createClient } from "@/lib/supabase/server";
import { FeedEventCard } from "@/components/feed/feed-event-card";
import { FeedTabs } from "@/components/feed/feed-tabs";

type FeedSearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function FeedPage({ searchParams }: { searchParams: FeedSearchParams }) {
  const sp = await searchParams;
  const tabRaw = typeof sp.tab === "string" ? sp.tab : Array.isArray(sp.tab) ? sp.tab[0] : "all";
  const tab = tabRaw === "friends" || tabRaw === "missed" ? tabRaw : "all";

  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: friends } = await supabase.from("friendships").select("requester_id, recipient_id").eq("status", "accepted");

  const friendIds = new Set<string>();
  for (const f of friends ?? []) {
    if (f.requester_id === user.id) friendIds.add(f.recipient_id);
    else if (f.recipient_id === user.id) friendIds.add(f.requester_id);
  }

  const { data: events } = await supabase
    .from("feed_events")
    .select("id, user_id, visibility, headline, event_type, created_at")
    .order("created_at", { ascending: false })
    .limit(120);

  const eventRows = events ?? [];
  const userIds = [...new Set(eventRows.map((e) => e.user_id))];

  const { data: profiles } =
    userIds.length > 0
      ? await supabase.from("public_profiles").select("id, name").in("id", userIds)
      : { data: [] as { id: string; name: string }[] };

  const nameByUser = new Map((profiles ?? []).map((p) => [p.id, p.name]));

  const eventIds = eventRows.map((e) => e.id);
  const { data: respects } =
    eventIds.length > 0
      ? await supabase.from("feed_event_respects").select("feed_event_id").in("feed_event_id", eventIds)
      : { data: [] as { feed_event_id: string }[] };

  const respectCount = new Map<string, number>();
  for (const r of respects ?? []) {
    respectCount.set(r.feed_event_id, (respectCount.get(r.feed_event_id) ?? 0) + 1);
  }

  let filtered = eventRows;
  if (tab === "missed")
    filtered = filtered.filter((e) => e.event_type === "missed" || e.event_type === "streak_broken");
  if (tab === "friends") filtered = filtered.filter((e) => e.user_id !== user.id && friendIds.has(e.user_id));

  return (
    <div className="px-5 py-6">
      <header className="border-b border-line pb-6">
        <h1 className="text-3xl uppercase text-paper">Feed</h1>
      </header>
      <FeedTabs active={tab} />
      <div>
        {filtered.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted">Nothing here yet.</p>
        ) : (
          filtered.map((e) => (
            <FeedEventCard
              headline={e.headline}
              id={e.id}
              key={e.id}
              name={nameByUser.get(e.user_id) ?? "Member"}
              respectCount={respectCount.get(e.id) ?? 0}
              visibility={e.visibility}
            />
          ))
        )}
      </div>
    </div>
  );
}
