import OpenAI from "openai";
import type { LedgerLog } from "@/lib/receipt-ledger/types";

export async function generateReceiptInsights(input: { title: string; logs: LedgerLog[] }): Promise<string[]> {
  if (input.logs.length < 7) {
    return ["Not enough record history for a meaningful read."];
  }

  if (!process.env.OPENAI_API_KEY) {
    const missed = input.logs.filter((log) => log.status === "missed").length;
    return [`${missed} missed entries are on record for this Receipt.`];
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
            'Generate 1 to 3 blunt, non-motivational accountability insights from receipt logs. Return JSON: {"insights":["..."]}. Do not invent data. If patterns are weak, return fewer insights.'
        },
        {
          role: "user",
          content: JSON.stringify({ title: input.title, logs: input.logs })
        }
      ]
    });

    const content = response.choices[0]?.message.content ?? '{"insights":[]}';
    const parsed = JSON.parse(content) as { insights?: unknown };
    if (!Array.isArray(parsed.insights)) return ["No clear pattern found yet."];
    return parsed.insights.filter((item): item is string => typeof item === "string").slice(0, 3);
  } catch {
    return ["Insights are unavailable right now."];
  }
}
