import { createHmac } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { POST } from "@/app/api/odswiez/route";
import { verifyRevalidation } from "@/lib/cms/verify";

const { revalidateTag } = vi.hoisted(() => ({ revalidateTag: vi.fn() }));
vi.mock("next/cache", () => ({ revalidateTag }));

const BODY = '{"tags":["oferty"]}';
const SECRET = "sekret-testowy";
const TS = 1766300000;
const SIG = "62404c600f4075b87a9e42e6d8d094f7acbbb59c7f36dd0f32bb0db596c48735";

const sign = (body: string, ts: number, secret = SECRET) =>
  createHmac("sha256", secret).update(`${ts}.${body}`).digest("hex");

describe("verifyRevalidation", () => {
  it("przyjmuje wspólny wektor z panelu", () => {
    expect(verifyRevalidation(BODY, String(TS), SIG, SECRET, TS)).toBe(true);
    expect(verifyRevalidation(BODY, String(TS), SIG.toUpperCase(), SECRET, TS)).toBe(true);
    expect(verifyRevalidation(BODY, String(TS), SIG, SECRET, TS + 300)).toBe(true);
    expect(verifyRevalidation(BODY, String(TS), SIG, SECRET, TS - 300)).toBe(true);
  });

  it("odrzuca zmienione body, podpis, sekret i zbyt stary albo przyszły timestamp", () => {
    expect(verifyRevalidation('{"tags":["paski"]}', String(TS), SIG, SECRET, TS)).toBe(false);
    expect(verifyRevalidation(BODY, String(TS), `${SIG.slice(0, -1)}0`, SECRET, TS)).toBe(false);
    expect(verifyRevalidation(BODY, String(TS), SIG, "inny-sekret", TS)).toBe(false);
    expect(verifyRevalidation(BODY, String(TS), SIG, SECRET, TS + 301)).toBe(false);
    expect(verifyRevalidation(BODY, String(TS), SIG, SECRET, TS - 301)).toBe(false);
    expect(verifyRevalidation(BODY, String(TS + 1), SIG, SECRET, TS)).toBe(false);
  });

  it("brak nagłówków, pusty sekret albo śmieci dają false", () => {
    expect(verifyRevalidation(BODY, null, SIG, SECRET, TS)).toBe(false);
    expect(verifyRevalidation(BODY, String(TS), null, SECRET, TS)).toBe(false);
    expect(verifyRevalidation(BODY, null, null, SECRET, TS)).toBe(false);
    expect(verifyRevalidation(BODY, String(TS), SIG, "", TS)).toBe(false);
    expect(verifyRevalidation(BODY, "1766300000.5", SIG, SECRET, TS)).toBe(false);
    expect(verifyRevalidation(BODY, " 1766300000", SIG, SECRET, TS)).toBe(false);
    expect(verifyRevalidation(BODY, String(TS), "zz", SECRET, TS)).toBe(false);
    expect(verifyRevalidation(BODY, String(TS), SIG.slice(0, 62), SECRET, TS)).toBe(false);
  });
});

describe("POST /api/odswiez", () => {
  const request = (body: string, headers: Record<string, string>) =>
    new Request("https://shinecar44.pl/api/odswiez", { method: "POST", body, headers });
  const now = () => Math.floor(Date.now() / 1000);
  const signed = (body: string, ts = now(), secret = SECRET) =>
    request(body, { "x-shine-timestamp": String(ts), "x-shine-signature": sign(body, ts, secret) });

  beforeEach(() => {
    vi.stubEnv("REVALIDATE_SECRET", SECRET);
    revalidateTag.mockClear();
  });
  afterEach(() => vi.unstubAllEnvs());

  it("odświeża dozwolone tagi i pomija inne; stare treści od razu wygasają", async () => {
    const res = await POST(signed('{"tags":["oferty","paski","realizacje","strona-glowna","uzytkownicy"]}'));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(revalidateTag.mock.calls).toEqual([
      ["oferty", { expire: 0 }],
      ["paski", { expire: 0 }],
      ["realizacje", { expire: 0 }],
      ["strona-glowna", { expire: 0 }],
    ]);
  });

  it("przyjmuje tagi stron i danych firmy, pomija nieznane", async () => {
    const res = await POST(signed('{"tags":["dane-firmy","o-nas","voucher","sklep","podstrony-uslug","nieznany"]}'));
    expect(res.status).toBe(200);
    expect(revalidateTag.mock.calls.map(([tag]) => tag)).toEqual([
      "dane-firmy",
      "o-nas",
      "voucher",
      "sklep",
      "podstrony-uslug",
    ]);
  });

  it("zły podpis, stary timestamp, brak nagłówków albo brak sekretu: 401 bez szczegółów", async () => {
    const cases = [
      request(BODY, { "x-shine-timestamp": String(now()), "x-shine-signature": SIG }),
      signed(BODY, now() - 301),
      signed(BODY, now(), "inny-sekret"),
      request(BODY, {}),
    ];
    for (const req of cases) {
      const res = await POST(req);
      expect(res.status).toBe(401);
      expect(await res.text()).not.toMatch(/podpis|signature|sekret|secret|timestamp/i);
    }
    vi.stubEnv("REVALIDATE_SECRET", "");
    expect((await POST(signed(BODY, now(), ""))).status).toBe(401);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("poprawnie podpisane, ale złe body: 401", async () => {
    for (const body of ["nie json", '{"tags":"oferty"}', "{}", '{"tags":[1]}']) {
      expect((await POST(signed(body))).status).toBe(401);
    }
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("zbyt duże body: 401", async () => {
    const body = JSON.stringify({ tags: ["oferty"], pad: "x".repeat(20_000) });
    expect((await POST(signed(body))).status).toBe(401);
    expect(revalidateTag).not.toHaveBeenCalled();
  });
});
