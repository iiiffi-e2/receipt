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

const friendshipIdSchema = z.object({ friendshipId: z.string().uuid() });

export async function acceptFriendshipAction(formData: FormData): Promise<void> {
  const parsed = friendshipIdSchema.safeParse({ friendshipId: formData.get("friendshipId") });
  if (!parsed.success) return;

  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user?.id) return;

  const { error } = await supabase
    .from("friendships")
    .update({ status: "accepted" })
    .eq("id", parsed.data.friendshipId)
    .eq("recipient_id", user.id)
    .eq("status", "pending");

  if (error) return;

  revalidatePath("/profile");
  revalidatePath("/feed");
}

export async function blockIncomingFriendshipAction(formData: FormData): Promise<void> {
  const parsed = friendshipIdSchema.safeParse({ friendshipId: formData.get("friendshipId") });
  if (!parsed.success) return;

  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user?.id) return;

  const { error } = await supabase
    .from("friendships")
    .update({ status: "blocked" })
    .eq("id", parsed.data.friendshipId)
    .eq("recipient_id", user.id)
    .eq("status", "pending");

  if (error) return;

  revalidatePath("/profile");
  revalidatePath("/feed");
}

export async function cancelOutgoingFriendRequestAction(formData: FormData): Promise<void> {
  const parsed = friendshipIdSchema.safeParse({ friendshipId: formData.get("friendshipId") });
  if (!parsed.success) return;

  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user?.id) return;

  const { error } = await supabase
    .from("friendships")
    .delete()
    .eq("id", parsed.data.friendshipId)
    .eq("requester_id", user.id)
    .eq("status", "pending");

  if (error) return;

  revalidatePath("/profile");
}
