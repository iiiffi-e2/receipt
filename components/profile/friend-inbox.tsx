import {
  acceptFriendshipAction,
  blockIncomingFriendshipAction,
  cancelOutgoingFriendRequestAction
} from "@/lib/actions/friendship-actions";
import { Button } from "@/components/ui/button";

export type FriendInboxRow = {
  id: string;
  requester_id: string;
  recipient_id: string;
  requesterName?: string;
  recipientName?: string;
};

export function FriendInbox({
  incoming,
  outgoing
}: {
  incoming: FriendInboxRow[];
  outgoing: FriendInboxRow[];
}) {
  return (
    <div className="space-y-6">
      {incoming.length > 0 ? (
        <section className="space-y-3 border border-line p-4">
          <p className="text-xs uppercase tracking-ledger text-muted">Friend requests</p>
          <ul className="space-y-3">
            {incoming.map((row) => (
              <li className="flex flex-col gap-2 border-b border-line pb-3 last:border-0 last:pb-0" key={row.id}>
                <p className="text-sm text-paper">{row.requesterName ?? "Member"}</p>
                <div className="flex gap-2">
                  <form action={acceptFriendshipAction} className="flex-1">
                    <input name="friendshipId" type="hidden" value={row.id} />
                    <Button className="w-full" type="submit">
                      Accept
                    </Button>
                  </form>
                  <form action={blockIncomingFriendshipAction} className="flex-1">
                    <input name="friendshipId" type="hidden" value={row.id} />
                    <Button
                      className="w-full border-line bg-transparent text-muted hover:bg-line/30 hover:text-paper"
                      type="submit"
                    >
                      Decline
                    </Button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {outgoing.length > 0 ? (
        <section className="space-y-3 border border-line p-4">
          <p className="text-xs uppercase tracking-ledger text-muted">Pending — you requested</p>
          <ul className="space-y-2">
            {outgoing.map((row) => (
              <li className="flex items-center justify-between gap-2 text-sm" key={row.id}>
                <span className="text-bone">{row.recipientName ?? "Member"}</span>
                <form action={cancelOutgoingFriendRequestAction}>
                  <input name="friendshipId" type="hidden" value={row.id} />
                  <Button
                    className="border-line bg-transparent px-3 py-2 text-[10px] text-muted hover:text-paper"
                    type="submit"
                  >
                    Cancel
                  </Button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
