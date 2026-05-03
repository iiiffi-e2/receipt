"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { reviewProofImage } from "@/lib/ai/proof-review";
import { buildFeedEvent } from "@/lib/feed/events";
import { createClient } from "@/lib/supabase/server";

const createReceiptSchema = z.object({
  title: z.string().min(2).max(80),
  category: z.string().min(2).max(40),
  frequencyType: z.enum(["daily", "weekly", "custom"]),
  frequencyTarget: z.coerce.number().int().min(1).max(7),
  visibility: z.enum(["private", "friends", "public"]),
  stakeNotifyFriends: z.coerce.boolean().default(false),
  proofRequired: z.coerce.boolean().default(false)
});

const logReceiptSchema = z.object({
  receiptId: z.string().uuid(),
  logDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  proofUrl: z.string().url().optional().or(z.literal("")),
  note: z.string().max(280).optional().or(z.literal(""))
});

export type ActionResult =
  | { ok: true; receiptId?: string; logId?: string }
  | { ok: false; error: string };

export async function createReceiptAction(formData: FormData): Promise<ActionResult> {
  const parsed = createReceiptSchema.safeParse({
    title: formData.get("title"),
    category: formData.get("category"),
    frequencyType: formData.get("frequencyType"),
    frequencyTarget: formData.get("frequencyTarget"),
    visibility: formData.get("visibility"),
    stakeNotifyFriends: formData.get("stakeNotifyFriends") === "on",
    proofRequired: formData.get("proofRequired") === "on"
  });

  if (!parsed.success) return { ok: false, error: "Receipt details are invalid." };

  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user?.id) return { ok: false, error: "You must be signed in." };

  const { count } = await supabase
    .from("receipts")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("status", "active");

  if ((count ?? 0) >= 3) return { ok: false, error: "You already have 3 active Receipts." };

  const { data, error } = await supabase
    .from("receipts")
    .insert({
      user_id: user.id,
      title: parsed.data.title.trim().toUpperCase(),
      category: parsed.data.category.trim(),
      frequency_type: parsed.data.frequencyType,
      frequency_target: parsed.data.frequencyTarget,
      visibility: parsed.data.visibility,
      stake_notify_friends: parsed.data.stakeNotifyFriends,
      stake_money_amount: null,
      proof_required: parsed.data.proofRequired
    })
    .select("id, title, category, visibility, user_id")
    .single();

  if (error || !data) return { ok: false, error: error?.message ?? "Could not create Receipt." };

  const feedEvent = buildFeedEvent({
    receiptId: data.id,
    userId: user.id,
    visibility: data.visibility,
    category: data.category,
    title: data.title,
    eventType: "new_receipt"
  });

  if (feedEvent) await supabase.from("feed_events").insert(feedEvent);

  revalidatePath("/home");
  revalidatePath("/receipts/new");
  return { ok: true, receiptId: data.id };
}

export async function archiveReceiptAction(formData: FormData): Promise<void> {
  const id = String(formData.get("receiptId") ?? "");
  if (!z.string().uuid().safeParse(id).success) return;

  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user?.id) return;

  const { error } = await supabase.from("receipts").update({ status: "archived" }).eq("id", id).eq("user_id", user.id);

  if (error) return;

  revalidatePath("/home");
  revalidatePath("/profile");
  revalidatePath(`/receipts/${id}`);
}

export async function logReceiptAction(formData: FormData): Promise<void> {
  const proofUrlInput = String(formData.get("proofUrl") ?? "").trim();
  const parsed = logReceiptSchema.safeParse({
    receiptId: formData.get("receiptId"),
    logDate: formData.get("logDate"),
    proofUrl: proofUrlInput || undefined,
    note: formData.get("note") || undefined
  });

  if (!parsed.success) return;

  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user?.id) return;

  const { data: receipt, error: receiptError } = await supabase
    .from("receipts")
    .select("*")
    .eq("id", parsed.data.receiptId)
    .eq("user_id", user.id)
    .single();

  if (receiptError || !receipt) return;

  const file = formData.get("proof");
  let proofPath: string | null = null;
  if (file instanceof File && file.size > 0) {
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const objectPath = `${user.id}/${receipt.id}/${Date.now()}-${safeName}`;
    const buf = Buffer.from(await file.arrayBuffer());
    const { error: upErr } = await supabase.storage.from("proofs").upload(objectPath, buf, {
      contentType: file.type || "application/octet-stream",
      upsert: false
    });
    if (upErr) return;
    proofPath = objectPath;
  }

  const storedProof = proofPath ?? (parsed.data.proofUrl || null);
  const hasProof = Boolean(storedProof);

  let verifiedStatus: "pending" | "verified" | "rejected" | "unverified" = hasProof ? "pending" : "unverified";
  let aiConfidence: number | null = null;
  let aiReason: string | null = null;

  let imageForReview: string | null = null;
  if (proofPath) {
    const { data: signed } = await supabase.storage.from("proofs").createSignedUrl(proofPath, 900);
    imageForReview = signed?.signedUrl ?? null;
  } else if (parsed.data.proofUrl) {
    imageForReview = parsed.data.proofUrl;
  }

  if (imageForReview) {
    const review = await reviewProofImage({
      imageUrl: imageForReview,
      receiptTitle: receipt.title,
      category: receipt.category
    });
    if (review) {
      verifiedStatus = review.verifiedStatus === "verified" ? "verified" : "rejected";
      aiConfidence = review.confidenceScore;
      aiReason = review.reason;
    }
  }

  const { data: log, error } = await supabase
    .from("receipt_logs")
    .insert({
      receipt_id: receipt.id,
      user_id: user.id,
      log_date: parsed.data.logDate,
      status: "logged",
      proof_type: hasProof ? "photo" : "manual",
      proof_url: storedProof,
      note: parsed.data.note?.trim() || null,
      verified_status: verifiedStatus,
      ai_confidence_score: aiConfidence,
      ai_review_reason: aiReason
    })
    .select("id")
    .single();

  if (error) {
    return;
  }

  if (!log) return;

  const feedEvent = buildFeedEvent({
    receiptId: receipt.id,
    userId: user.id,
    visibility: receipt.visibility,
    category: receipt.category,
    title: receipt.title,
    eventType: "logged"
  });

  if (feedEvent) await supabase.from("feed_events").insert(feedEvent);

  revalidatePath("/log");
  revalidatePath("/home");
  revalidatePath(`/receipts/${receipt.id}`);
}
