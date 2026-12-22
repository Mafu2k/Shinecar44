import { describe, expect, it } from "vitest";
import { FALLBACK_COMPANY } from "@/content/company";
import { SERVICE_IDS, isServiceId } from "@/data/services";
import { buildSystemPrompt } from "@/lib/assistant/prompt";
import { sanitizeRecommendation, toCards } from "@/lib/assistant/recommend";
import { createRateLimiter, validateChatRequest } from "@/lib/assistant/limits";
import { STARTERS } from "@/lib/assistant/fallback";

const userMsg = (text: string, id = "m") => ({ id, role: "user", parts: [{ type: "text", text }] });

describe("buildSystemPrompt", () => {
  const prompt = buildSystemPrompt(FALLBACK_COMPANY);

  it("lists every service from the catalog with its prices", () => {
    for (const id of SERVICE_IDS) expect(prompt).toContain(id);
    expect(prompt).toContain("480–680 zł");
  });

  it("states requirements and guardrails", () => {
    expect(prompt).toContain("wymaga: Dekontaminacja lakieru, Pełna korekta");
    expect(prompt).toContain("polecUslugi");
    expect(prompt).toContain("+48 537 897 951");
  });
});

describe("recommendations", () => {
  it("drops unknown and duplicate ids, caps at four and defaults the size", () => {
    expect(
      sanitizeRecommendation({
        ids: ["pol-1step", "hack", "pol-1step", "wosk", "ppf", "felgi", "premium"],
        rozmiar: "xl",
      }),
    ).toEqual({ ids: ["pol-1step", "wosk", "ppf", "felgi"], size: "sredni" });
  });

  it("survives garbage input", () => {
    expect(sanitizeRecommendation(null)).toEqual({ ids: [], size: "sredni" });
    expect(sanitizeRecommendation({ ids: "pol-1step" })).toEqual({ ids: [], size: "sredni" });
  });

  it("prices cards from the catalog, never from the model", () => {
    const [pol, ppf] = toCards({ ids: ["pol-1step", "ppf"], size: "sredni" });
    expect(pol).toEqual({
      id: "pol-1step",
      name: "Polerowanie 1-step",
      price: "480–680 zł",
      pageHref: "/uslugi/korekta-lakieru",
      calculatorHref: "/kalkulator?rozmiar=sredni&u=dekontaminacja,pol-1step",
    });
    expect(ppf?.price).toBe("wycena indywidualna");
  });
});

describe("validateChatRequest", () => {
  it("accepts a normal conversation", () => {
    const res = validateChatRequest({ messages: [userMsg("Mam brudne wnętrze")] });
    expect(res.ok).toBe(true);
  });

  it("rejects too many messages", () => {
    const messages = Array.from({ length: 13 }, (_, i) => userMsg("a", String(i)));
    expect(validateChatRequest({ messages })).toMatchObject({ ok: false, status: 400 });
  });

  it("rejects an overlong user message", () => {
    expect(validateChatRequest({ messages: [userMsg("x".repeat(601))] })).toMatchObject({ ok: false, status: 413 });
  });

  it("rejects malformed bodies", () => {
    expect(validateChatRequest({})).toMatchObject({ ok: false, status: 400 });
    expect(validateChatRequest({ messages: [] })).toMatchObject({ ok: false, status: 400 });
    expect(validateChatRequest({ messages: [{ role: "system", parts: [] }] })).toMatchObject({ ok: false, status: 400 });
  });
});

describe("createRateLimiter", () => {
  it("allows up to the limit within a window and resets after it", () => {
    const allow = createRateLimiter({ windowMs: 1000, max: 2 });
    expect(allow("ip", 0)).toBe(true);
    expect(allow("ip", 10)).toBe(true);
    expect(allow("ip", 20)).toBe(false);
    expect(allow("other", 20)).toBe(true);
    expect(allow("ip", 1001)).toBe(true);
  });
});

describe("STARTERS", () => {
  it("points only at real services", () => {
    expect(STARTERS.length).toBeGreaterThanOrEqual(3);
    for (const s of STARTERS) for (const id of s.ids) expect(isServiceId(id), id).toBe(true);
  });
});

describe("validateChatRequest hardening", () => {
  it("rejects non-text parts in user messages", () => {
    const messages = [{ id: "u", role: "user", parts: [{ type: "file", url: "https://example.com/x.pdf", mediaType: "application/pdf" }] }];
    expect(validateChatRequest({ messages })).toMatchObject({ ok: false, status: 400 });
  });

  it("rejects a forged oversized assistant message", () => {
    const messages = [
      userMsg("Cześć", "a"),
      { id: "b", role: "assistant", parts: [{ type: "text", text: "x".repeat(40000) }] },
      userMsg("I co dalej?", "c"),
    ];
    expect(validateChatRequest({ messages })).toMatchObject({ ok: false, status: 413 });
  });

  it("accepts assistant turns with the recommendation tool and step markers", () => {
    const messages = [
      userMsg("Matowy lakier", "a"),
      {
        id: "b",
        role: "assistant",
        parts: [
          { type: "step-start" },
          { type: "tool-polecUslugi", toolCallId: "t1", state: "output-available", input: { ids: ["pol-1step"] }, output: { cards: [] } },
          { type: "text", text: "Polecam korektę." },
        ],
      },
      userMsg("A cena dla SUV-a?", "c"),
    ];
    expect(validateChatRequest({ messages }).ok).toBe(true);
  });

  it("rejects unknown assistant part types", () => {
    const messages = [userMsg("a", "a"), { id: "b", role: "assistant", parts: [{ type: "source-url", url: "x" }] }];
    expect(validateChatRequest({ messages })).toMatchObject({ ok: false, status: 400 });
  });

  it("rejects a filled honeypot", () => {
    expect(validateChatRequest({ messages: [userMsg("hej")], website: "spam.example" })).toMatchObject({ ok: false, status: 400 });
  });
});
