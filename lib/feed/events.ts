import type { Json } from "@/lib/supabase/types";
import type { FeedEventType, ReceiptVisibility } from "./visibility";
import { shouldCreateFeedEvent } from "./visibility";

export function buildFeedHeadline(input: {
  category: string;
  title: string;
  eventType: FeedEventType;
  streakDays?: number;
}): string {
  if (input.eventType === "streak_milestone")
    return `${input.category} - ${input.streakDays ?? 0}-DAY STREAK`;
  if (input.eventType === "streak_broken")
    return `${input.category} - STREAK BROKEN - ${input.streakDays ?? 0} DAYS`;
  if (input.eventType === "missed") return `${input.category} - MISSED`;
  if (input.eventType === "new_receipt") return `${input.category} - NEW RECEIPT STARTED`;
  if (input.eventType === "weekly_summary") return `${input.category} - WEEKLY SUMMARY`;
  return `${input.category} - LOGGED`;
}

export function buildFeedEvent(input: {
  receiptId: string;
  userId: string;
  visibility: ReceiptVisibility;
  category: string;
  title: string;
  eventType: FeedEventType;
  streakDays?: number;
}): {
  receipt_id: string;
  user_id: string;
  visibility: "friends" | "public";
  event_type: FeedEventType;
  headline: string;
  metadata: Json;
  ranking_metadata: Json;
} | null {
  if (!shouldCreateFeedEvent(input.visibility, input.eventType)) return null;
  return {
    receipt_id: input.receiptId,
    user_id: input.userId,
    visibility: input.visibility === "public" ? "public" : "friends",
    event_type: input.eventType,
    headline: buildFeedHeadline(input),
    metadata: {
      category: input.category,
      title: input.title,
      streakDays: input.streakDays ?? null
    },
    ranking_metadata: { meaningful: input.eventType !== "logged" }
  };
}
