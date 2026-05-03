import OpenAI from "openai";

export type ProofReviewResult = {
  verifiedStatus: "verified" | "rejected";
  confidenceScore: number;
  reason: string;
};

export async function reviewProofImage(input: {
  imageUrl: string;
  receiptTitle: string;
  category: string;
}): Promise<ProofReviewResult | null> {
  if (!process.env.OPENAI_API_KEY) {
    return null;
  }

  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const model = process.env.AI_MODEL ?? "gpt-4o-mini";

  try {
    const response = await client.chat.completions.create({
      model,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You review proof images for an accountability ledger. Return JSON with verifiedStatus ('verified' or 'rejected'), confidenceScore from 0 to 1, and reason. Be strict and concise. Do not flatter."
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `Receipt: ${input.receiptTitle}. Category: ${input.category}. Does the image plausibly support this action?`
            },
            { type: "image_url", image_url: { url: input.imageUrl } }
          ]
        }
      ]
    });

    const content = response.choices[0]?.message.content ?? "{}";
    const parsed = JSON.parse(content) as Partial<ProofReviewResult>;

    return {
      verifiedStatus: parsed.verifiedStatus === "verified" ? "verified" : "rejected",
      confidenceScore:
        typeof parsed.confidenceScore === "number" ? Math.max(0, Math.min(1, parsed.confidenceScore)) : 0,
      reason:
        typeof parsed.reason === "string"
          ? parsed.reason.slice(0, 240)
          : "AI review returned no reason."
    };
  } catch {
    return {
      verifiedStatus: "rejected",
      confidenceScore: 0,
      reason: "AI review request failed."
    };
  }
}
