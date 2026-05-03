export type ReceiptVisibility = "private" | "friends" | "public";
export type FeedEventType =
  | "logged"
  | "missed"
  | "streak_milestone"
  | "streak_broken"
  | "weekly_summary"
  | "new_receipt";

const publicMeaningfulEvents = new Set<FeedEventType>([
  "missed",
  "streak_milestone",
  "streak_broken",
  "weekly_summary",
  "new_receipt"
]);

export function canViewReceipt(input: {
  viewerId: string;
  ownerId: string;
  visibility: ReceiptVisibility;
  acceptedFriendIds: string[];
}): boolean {
  if (input.viewerId === input.ownerId) return true;
  if (input.visibility === "private") return false;
  if (input.visibility === "public") return true;
  return input.acceptedFriendIds.includes(input.viewerId);
}

export function shouldCreateFeedEvent(visibility: ReceiptVisibility, eventType: FeedEventType): boolean {
  if (visibility === "private") return false;
  if (visibility === "friends") return true;
  return publicMeaningfulEvents.has(eventType);
}
