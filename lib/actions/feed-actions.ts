"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const respectSchema = z.object({ feedEventId: z.string().uuid() });

export async function respectFeedEventAction(formData: FormData): Promise<void> {
  const parsed = respectSchema.safeParse({ feedEventId: formData.get("feedEventId") });
  if (!parsed.success) return;

  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user?.id) return;

  const { error } = await supabase.from("feed_event_respects").insert({
    feed_event_id: parsed.data.feedEventId,
    user_id: user.id
  });

  if (error && error.code !== "23505") return;

  revalidatePath("/feed");
}
