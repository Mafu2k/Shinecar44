import type { UIMessage } from "ai";
import { ASSISTANT_TOOL, MAX_MESSAGES, MAX_USER_CHARS } from "@/lib/assistant/model";

export type ChatRequestCheck =
  | { ok: true; messages: UIMessage[] }
  | { ok: false; status: 400 | 413; error: string };

type RawPart = { type?: unknown; text?: unknown };
type RawMessage = { role?: unknown; parts?: unknown };

const MAX_CONVERSATION_CHARS = 30000;
const USER_PARTS = new Set(["text"]);
const ASSISTANT_PARTS = new Set(["text", "step-start", `tool-${ASSISTANT_TOOL}`]);

const invalid = { ok: false, status: 400, error: "invalid_request" } as const;

function textOf(parts: RawPart[]): string {
  return parts.map((p) => (p?.type === "text" && typeof p.text === "string" ? p.text : "")).join("");
}

export function validateChatRequest(body: unknown): ChatRequestCheck {
  const raw = body as { messages?: unknown; website?: unknown } | null;
  if (typeof raw?.website === "string" && raw.website.trim() !== "") return invalid;
  const messages = raw?.messages;
  if (!Array.isArray(messages) || messages.length === 0) return invalid;
  if (messages.length > MAX_MESSAGES) return { ok: false, status: 400, error: "conversation_too_long" };

  for (const m of messages as RawMessage[]) {
    if (!Array.isArray(m?.parts)) return invalid;
    const allowed = m.role === "user" ? USER_PARTS : m.role === "assistant" ? ASSISTANT_PARTS : null;
    const parts = m.parts as RawPart[];
    if (!allowed || !parts.every((p) => typeof p?.type === "string" && allowed.has(p.type))) return invalid;
    if (m.role === "user" && textOf(parts).length > MAX_USER_CHARS) {
      return { ok: false, status: 413, error: "message_too_long" };
    }
  }

  if (JSON.stringify(messages).length > MAX_CONVERSATION_CHARS) {
    return { ok: false, status: 413, error: "conversation_too_large" };
  }
  return { ok: true, messages: messages as UIMessage[] };
}

export function createRateLimiter({ windowMs, max }: { windowMs: number; max: number }) {
  // Per-instance memory: on serverless each instance counts separately, so this only blunts bursts.
  const hits = new Map<string, number[]>();
  return (key: string, now: number = Date.now()): boolean => {
    const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= max) {
      hits.set(key, recent);
      return false;
    }
    recent.push(now);
    hits.set(key, recent);
    return true;
  };
}
