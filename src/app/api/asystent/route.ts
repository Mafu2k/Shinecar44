import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  isStepCount,
  streamText,
  toUIMessageStream,
  tool,
} from "ai";
import { z } from "zod";
import { buildSystemPrompt } from "@/lib/assistant/prompt";
import { sanitizeRecommendation, toCards } from "@/lib/assistant/recommend";
import { createRateLimiter, validateChatRequest } from "@/lib/assistant/limits";
import { ASSISTANT_MODEL, ASSISTANT_TOOL } from "@/lib/assistant/model";

const allow = createRateLimiter({ windowMs: 10 * 60 * 1000, max: 20 });

const json = (status: number, error: string) => Response.json({ error }, { status });

export async function POST(request: Request) {
  // On Vercel the gateway authenticates through the request's OIDC token, so only local runs need the key.
  if (!process.env.AI_GATEWAY_API_KEY && !process.env.VERCEL) {
    return json(503, "assistant_unavailable");
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!allow(ip)) return json(429, "rate_limited");

  const check = validateChatRequest(await request.json().catch(() => null));
  if (!check.ok) return json(check.status, check.error);

  const result = streamText({
    model: ASSISTANT_MODEL,
    system: buildSystemPrompt(),
    messages: await convertToModelMessages(check.messages),
    maxOutputTokens: 500,
    stopWhen: isStepCount(2),
    tools: {
      [ASSISTANT_TOOL]: tool({
        description: "Pokaż klientowi karty polecanych usług z katalogu z cenami i linkami.",
        inputSchema: z.object({
          ids: z.array(z.string()).describe("Id usług z katalogu, maksymalnie 4"),
          rozmiar: z.enum(["maly", "sredni", "duzy"]).optional().describe("Rozmiar auta, jeśli znany"),
        }),
        execute: async (input) => ({ cards: toCards(sanitizeRecommendation(input)) }),
      }),
    },
  });

  return createUIMessageStreamResponse({ stream: toUIMessageStream({ stream: result.stream }) });
}
