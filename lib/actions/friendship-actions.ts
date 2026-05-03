"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const friendSchema = z.object({ email: z.string().email() });

export async function requestFriendAction(formData: FormData): Promise<void> {
  const parsed = friendSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) return;

  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user?.id) return;

  const { data: rows, error: rpcError } = await supabase.rpc("find_profile_by_email", {
    search_email: parsed.data.email.trim().toLowerCase()
  });

  if (rpcError) return;
  const recipient = rows?.[0];
  if (!recipient) return;
  if (recipient.id === user.id) return;

  const { error } = await supabase.from("friendships").insert({
    requester_id: user.id,
    recipient_id: recipient.id,
    status: "pending"
  });

  if (error && error.code !== "23505") return;

  revalidatePath("/profile");
}
