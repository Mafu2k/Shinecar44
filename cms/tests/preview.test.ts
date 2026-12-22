import { randomUUID } from "node:crypto";
import { Forbidden, ValidationError, type Payload } from "payload";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { verifyPreviewPath } from "../../src/lib/cms/preview";
import { API_KEY_ROLE_MESSAGE } from "../src/collections/Users";
import { backupEndpoint } from "../src/endpoints/backup";
import { LINK_ERROR } from "../src/fields/cta";
import { DOCUMENT_PATHS, PREVIEW_TTL_SEC, URL_STEP_SEC, livePreviewUrl, signPreviewPath } from "../src/lib/preview";
import { securityHeaders } from "../src/security/headers";
import type { User } from "../src/payload-types";
import { getTestPayload } from "./helpers";

const SECRET = "sekret-podgladu-testowy-0123456789";
const PASSWORD = "Kr0kodyl-na-felgach!";
const MINUTE = 60_000;
const NOW = Date.UTC(2026, 11, 22, 12, 0, 10);

type ErrorWithData = { data?: { errors?: { path: string; message: string }[] } };

describe("podpis linku podglądu", () => {
  it("podpis z panelu przechodzi weryfikację strony", () => {
    for (const path of ["/", "/voucher", "/oferty/zima-2026", "/uslugi/korekta-lakieru", "/realizacje"]) {
      const params = new URLSearchParams(signPreviewPath(path, SECRET, NOW));
      expect(verifyPreviewPath(params, SECRET, NOW)).toBe(path);
    }
  });

  it("zwraca sciezka, wazne i podpis HMAC-SHA256", () => {
    const params = new URLSearchParams(signPreviewPath("/voucher", SECRET, NOW));
    expect([...params.keys()]).toEqual(["sciezka", "wazne", "podpis"]);
    expect(params.get("sciezka")).toBe("/voucher");
    expect(params.get("podpis")).toMatch(/^[0-9a-f]{64}$/);
    const expires = Number(params.get("wazne")) * 1000;
    expect(expires - NOW).toBeGreaterThan(0);
    expect(expires - NOW).toBeLessThanOrEqual(PREVIEW_TTL_SEC * 1000);
  });

  it("link jest ważny co najmniej 9 i najwyżej 10 minut od wygenerowania", () => {
    for (const signedAt of [NOW, NOW + 25_000, NOW + 49_000]) {
      const params = new URLSearchParams(signPreviewPath("/voucher", SECRET, signedAt));
      expect(URL_STEP_SEC).toBe(60);
      expect(verifyPreviewPath(params, SECRET, signedAt + 9 * MINUTE), String(signedAt)).toBe("/voucher");
      expect(verifyPreviewPath(params, SECRET, signedAt + 10 * MINUTE + 1000), String(signedAt)).toBeNull();
    }
  });

  it("autozapis w ciągu tej samej minuty nie zmienia adresu podglądu, więc ramka się nie przeładowuje", () => {
    expect(signPreviewPath("/voucher", SECRET, NOW + 30_000)).toBe(signPreviewPath("/voucher", SECRET, NOW));
  });

  it("inny sekret nie przechodzi", () => {
    const params = new URLSearchParams(signPreviewPath("/voucher", SECRET, NOW));
    expect(verifyPreviewPath(params, "inny-sekret", NOW)).toBeNull();
  });
});

describe("adres podglądu w panelu", () => {
  const env = (values: Record<string, string>) => {
    for (const [name, value] of Object.entries(values)) vi.stubEnv(name, value);
  };
  afterEach(() => vi.unstubAllEnvs());

  it("ścieżka dokumentu jest ta sama co w zakładce Wygląd w Google", () => {
    expect(DOCUMENT_PATHS["strona-glowna"]).toBe("/");
    expect(DOCUMENT_PATHS["o-nas"]).toBe("/o-nas");
    expect(DOCUMENT_PATHS.voucher).toBe("/voucher");
    expect(DOCUMENT_PATHS.sklep).toBe("/sklep");
    expect(DOCUMENT_PATHS.paski).toBe("/");
    expect(DOCUMENT_PATHS.realizacje).toBe("/realizacje");
    expect(DOCUMENT_PATHS.oferty({ adres: "zima" })).toBe("/oferty/zima");
    expect(DOCUMENT_PATHS["podstrony-uslug"]({ adres: "pakiety" })).toBe("/uslugi/pakiety");
  });

  it("buduje podpisany adres strony po stronie serwera", () => {
    env({ PREVIEW_SECRET: SECRET, SITE_URL: "https://strona.example/" });
    vi.useFakeTimers({ now: NOW });
    try {
      const url = new URL(livePreviewUrl({ slug: "oferty", data: { adres: "zima-2026" } })!);
      expect(url.origin + url.pathname).toBe("https://strona.example/api/podglad");
      expect(verifyPreviewPath(url.searchParams, SECRET, NOW)).toBe("/oferty/zima-2026");
      expect(new URL(livePreviewUrl({ slug: "voucher", data: {} })!).searchParams.get("sciezka")).toBe("/voucher");
      expect(new URL(livePreviewUrl({ slug: "paski", data: {} })!).searchParams.get("sciezka")).toBe("/");
      expect(new URL(livePreviewUrl({ slug: "podstrony-uslug", data: { adres: "pakiety" } })!).searchParams.get("sciezka")).toBe(
        "/uslugi/pakiety",
      );
      expect(url.href).not.toContain(SECRET);
    } finally {
      vi.useRealTimers();
    }
  });

  it("pasek tylko na wybranych stronach otwiera podgląd na pierwszej z nich", () => {
    env({ PREVIEW_SECRET: SECRET, SITE_URL: "https://strona.example" });
    const path = (data: Record<string, unknown>) =>
      new URL(livePreviewUrl({ slug: "paski", data })!).searchParams.get("sciezka");
    expect(path({ gdzie: "wybrane", strony: ["/voucher", "/sklep"] })).toBe("/voucher");
    expect(path({ gdzie: "wybrane", strony: ["/oferty"] })).toBe("/oferty");
    expect(path({ gdzie: "wszedzie", strony: ["/voucher"] })).toBe("/");
    expect(path({ gdzie: "wybrane", strony: [] })).toBe("/");
    expect(path({ gdzie: "wybrane", strony: ["//evil.example"] })).toBe("/");
    expect(path({})).toBe("/");
  });

  it("bez sekretu albo adresu strony nie ma podglądu", () => {
    env({ PREVIEW_SECRET: "", SITE_URL: "https://strona.example" });
    expect(livePreviewUrl({ slug: "voucher", data: {} })).toBeNull();
    env({ PREVIEW_SECRET: SECRET, SITE_URL: "" });
    expect(livePreviewUrl({ slug: "voucher", data: {} })).toBeNull();
    env({ PREVIEW_SECRET: SECRET, SITE_URL: "javascript:alert(1)" });
    expect(livePreviewUrl({ slug: "voucher", data: {} })).toBeNull();
  });

  it("oferta bez poprawnego adresu nie ma podglądu", () => {
    env({ PREVIEW_SECRET: SECRET, SITE_URL: "https://strona.example" });
    expect(livePreviewUrl({ slug: "oferty", data: {} })).toBeNull();
    expect(livePreviewUrl({ slug: "oferty", data: { adres: "../uzytkownicy" } })).toBeNull();
    expect(livePreviewUrl({ slug: "uzytkownicy", data: {} })).toBeNull();
  });

  it("panel może osadzić stronę w ramce", () => {
    const csp = securityHeaders("https://panel.example", "https://strona.example/sciezka").find(
      (header) => header.key === "Content-Security-Policy",
    )!.value;
    expect(csp).toContain("frame-src 'self' https://strona.example;");
    expect(securityHeaders("https://panel.example").find((h) => h.key === "Content-Security-Policy")!.value).toContain(
      "frame-src 'self';",
    );
  });
});

describe("konto podglądu", () => {
  let payload: Payload;
  let owner: User;
  let editor: User;
  let preview: User;
  let previewKey: string;
  let siteKey: string;

  const call = async (method: "GET" | "POST", query: string, key: string, body?: unknown) => {
    const routes = await import("@payloadcms/next/routes");
    const { default: config } = await import("../src/payload.config");
    const handler = method === "GET" ? routes.REST_GET(config) : routes.REST_POST(config);
    const pathname = query.split("?")[0]!;
    const headers: Record<string, string> = { Authorization: `uzytkownicy API-Key ${key}` };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    return handler(
      new Request(`http://localhost:3100/api${query}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
      { params: Promise.resolve({ slug: pathname.slice(1).split("/") }) },
    );
  };
  const rest = (query: string, key = previewKey) => call("GET", query, key);

  beforeAll(async () => {
    payload = await getTestPayload();
    owner = await payload.create({
      collection: "uzytkownicy",
      data: { email: "wlasciciel@podglad.test", password: PASSWORD, rola: "wlasciciel" },
    });
    editor = await payload.create({
      collection: "uzytkownicy",
      data: { email: "redaktor@podglad.test", password: "Pianka-aktywna-na-szyby-7", rola: "redaktor" },
      user: owner,
      overrideAccess: false,
    });
    previewKey = randomUUID();
    preview = await payload.create({
      collection: "uzytkownicy",
      data: { email: "podglad@podglad.test", password: PASSWORD, rola: "podglad", enableAPIKey: true, apiKey: previewKey },
      user: owner,
      overrideAccess: false,
    });
    siteKey = randomUUID();
    await payload.create({
      collection: "uzytkownicy",
      data: { email: "strona@podglad.test", password: PASSWORD, rola: "strona", enableAPIKey: true, apiKey: siteKey },
      user: owner,
      overrideAccess: false,
    });
  });

  it("kluczem API czyta szkic oferty i globalu", async () => {
    await payload.create({
      collection: "oferty",
      data: { tytul: "Szkic oferty do podglądu", zajawka: "Jeszcze nieopublikowana.", _status: "draft" } as never,
      draft: true,
      user: editor,
      overrideAccess: false,
    });
    await payload.updateGlobal({
      slug: "voucher",
      data: { tytul: "Szkic vouchera do podglądu", _status: "draft" } as never,
      draft: true,
      user: editor,
      overrideAccess: false,
    });

    const offers = await rest("/oferty?draft=true&depth=1&limit=100");
    expect(offers.status).toBe(200);
    expect(await offers.text()).toContain("Szkic oferty do podglądu");

    const voucher = await rest("/globals/voucher?draft=true&depth=1");
    expect(voucher.status).toBe(200);
    expect(await voucher.text()).toContain("Szkic vouchera do podglądu");

    for (const query of ["/realizacje?draft=true", "/paski?draft=true", "/podstrony-uslug?draft=true", "/media"]) {
      expect((await rest(query)).status, query).toBe(200);
    }
    for (const slug of ["strona-glowna", "o-nas", "sklep", "dane-firmy"]) {
      expect((await rest(`/globals/${slug}?draft=true`)).status, slug).toBe(200);
    }
  });

  it("nie czyta kont, prób logowania, wersji ani kopii", async () => {
    expect((await rest("/uzytkownicy")).status).toBe(403);
    expect((await rest(`/uzytkownicy/${preview.id}`)).status).toBe(403);
    expect((await rest(`/uzytkownicy/${owner.id}`)).status).toBe(403);
    expect((await rest("/proby-logowania")).status).toBe(403);
    expect((await rest("/oferty/versions")).status).toBe(403);

    const user = (await payload.auth({ headers: new Headers({ Authorization: `uzytkownicy API-Key ${previewKey}` }) })).user;
    expect(user?.id).toBe(preview.id);
    const res = await backupEndpoint.handler({
      headers: new Headers({ Authorization: `uzytkownicy API-Key ${previewKey}` }),
      payload,
      user,
    } as never);
    expect(res.status).toBe(401);
  });

  it("klucze strony i podglądu nie czytają ani nie zakładają blokad ani ustawień", async () => {
    const offer = await payload.create({
      collection: "oferty",
      data: { tytul: "Oferta do blokady", _status: "draft" } as never,
      draft: true,
      user: editor,
      overrideAccess: false,
    });
    for (const [who, key] of [
      ["podglad", previewKey],
      ["strona", siteKey],
    ] as const) {
      const user = (await payload.auth({ headers: new Headers({ Authorization: `uzytkownicy API-Key ${key}` }) })).user!;
      const lock = { document: { relationTo: "oferty", value: offer.id }, user: { relationTo: "uzytkownicy", value: user.id } };
      const checks = [
        await call("GET", "/payload-locked-documents", key),
        await call("POST", "/payload-locked-documents", key, lock),
        await call("GET", "/payload-preferences", key),
        await call("POST", "/payload-preferences", key, { key: "nav", value: {}, user: lock.user }),
        await call("GET", "/payload-preferences/nav", key),
        await call("POST", "/payload-preferences/nav", key, { value: { open: true } }),
      ];
      expect(
        checks.map((res) => res.status),
        who,
      ).toEqual([403, 403, 403, 403, 403, 403]);
    }
    const locks = await payload.find({
      collection: "payload-locked-documents",
      where: { "document.value": { equals: offer.id } },
      overrideAccess: true,
    });
    expect(locks.totalDocs).toBe(0);
    const preferences = await payload.find({
      collection: "payload-preferences",
      where: { "user.value": { equals: preview.id } },
      overrideAccess: true,
    });
    expect(preferences.totalDocs).toBe(0);
  });

  it("redaktor nadal zakłada i czyta blokady oraz swoje ustawienia", async () => {
    const as = { user: editor, overrideAccess: false } as const;
    const offer = await payload.create({
      collection: "oferty",
      data: { tytul: "Oferta redaktora do blokady", _status: "draft" } as never,
      draft: true,
      ...as,
    });
    const lock = await payload.create({
      collection: "payload-locked-documents",
      data: {
        document: { relationTo: "oferty", value: offer.id },
        user: { relationTo: "uzytkownicy", value: editor.id },
      },
      ...as,
    });
    const found = await payload.find({
      collection: "payload-locked-documents",
      where: { id: { equals: lock.id } },
      ...as,
    });
    expect(found.totalDocs).toBe(1);
    await payload.delete({ collection: "payload-locked-documents", id: lock.id, ...as });
    const preference = await payload.create({
      collection: "payload-preferences",
      data: { key: "nav", value: { open: true }, user: { relationTo: "uzytkownicy", value: editor.id } },
      ...as,
    });
    const own = await payload.find({ collection: "payload-preferences", where: { key: { equals: "nav" } }, ...as });
    expect(own.docs.map((doc) => doc.id)).toContain(preference.id);
  });

  it("nie zapisuje niczego", async () => {
    const as = { user: preview, overrideAccess: false } as const;
    await expect(
      payload.create({ collection: "oferty", data: { tytul: "x", _status: "draft" } as never, draft: true, ...as }),
    ).rejects.toBeInstanceOf(Forbidden);
    for (const collection of ["paski", "realizacje"] as const) {
      await expect(
        payload.create({ collection, data: { _status: "draft" } as never, draft: true, ...as }),
      ).rejects.toBeInstanceOf(Forbidden);
    }
    const page = await payload.find({ collection: "podstrony-uslug", limit: 1, depth: 0 });
    if (page.docs[0]) {
      await expect(
        payload.update({ collection: "podstrony-uslug", id: page.docs[0].id, data: { naglowek: "x" } as never, ...as }),
      ).rejects.toBeInstanceOf(Forbidden);
    }
    for (const slug of ["strona-glowna", "o-nas", "voucher", "sklep", "dane-firmy"] as const) {
      await expect(payload.updateGlobal({ slug, data: {} as never, draft: true, ...as })).rejects.toBeInstanceOf(Forbidden);
    }
    await expect(
      payload.create({ collection: "uzytkownicy", data: { email: "x@podglad.test", password: PASSWORD, rola: "redaktor" }, ...as }),
    ).rejects.toBeInstanceOf(Forbidden);
    await expect(
      payload.update({ collection: "uzytkownicy", id: preview.id, data: { imie: "Podgląd" }, ...as }),
    ).rejects.toBeInstanceOf(Forbidden);
    await expect(
      payload.create({ collection: "media", data: { alt: "x" } as never, ...as }),
    ).rejects.toBeInstanceOf(Forbidden);
  });

  it("nie wchodzi do panelu", async () => {
    const admin = payload.collections.uzytkownicy.config.access.admin!;
    expect(await admin({ req: { user: preview } } as never)).toBe(false);
    expect(await admin({ req: { user: editor } } as never)).toBe(true);
  });

  it("redaktor nie dostaje klucza API, a konto podglądu tak", async () => {
    const key = randomUUID();
    const error = await payload
      .create({
        collection: "uzytkownicy",
        data: { email: "redaktor-klucz@podglad.test", password: PASSWORD, rola: "redaktor", enableAPIKey: true, apiKey: key },
        user: owner,
        overrideAccess: false,
      })
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ValidationError);
    expect((error as ErrorWithData).data?.errors).toEqual([{ path: "enableAPIKey", message: API_KEY_ROLE_MESSAGE }]);
    const byKey = async (value: string) =>
      (await payload.auth({ headers: new Headers({ Authorization: `uzytkownicy API-Key ${value}` }) })).user;
    expect(await byKey(key)).toBeNull();
    expect((await byKey(previewKey))?.id).toBe(preview.id);
  });

  it("adres przycisku oferty jest sprawdzany także w szkicu i przy autozapisie", async () => {
    const as = { user: editor, overrideAccess: false } as const;
    const unsafe = { rodzaj: "link", url: "javascript:alert(1)" };
    const created = await payload
      .create({
        collection: "oferty",
        data: { tytul: "Szkic z przyciskiem", _status: "draft", przycisk: unsafe } as never,
        draft: true,
        ...as,
      })
      .catch((e: unknown) => e);
    expect(created).toBeInstanceOf(ValidationError);
    expect((created as ErrorWithData).data?.errors).toEqual([{ path: "przycisk.url", message: LINK_ERROR }]);

    const draft = await payload.create({
      collection: "oferty",
      data: { tytul: "Szkic do autozapisu", _status: "draft" } as never,
      draft: true,
      ...as,
    });
    for (const autosave of [false, true]) {
      await expect(
        payload.update({
          collection: "oferty",
          id: draft.id,
          data: { przycisk: unsafe, _status: "draft" } as never,
          draft: true,
          autosave,
          ...as,
        }),
      ).rejects.toBeInstanceOf(ValidationError);
    }
    const saved = await payload.update({
      collection: "oferty",
      id: draft.id,
      data: { przycisk: { rodzaj: "link", url: "/voucher" }, _status: "draft" } as never,
      draft: true,
      autosave: true,
      ...as,
    });
    expect(saved.przycisk?.url).toBe("/voucher");
  });

  it("szkice zapisują się same co 800 ms", () => {
    for (const slug of ["oferty", "paski", "realizacje", "podstrony-uslug"] as const) {
      expect(payload.collections[slug].config.versions?.drafts, slug).toMatchObject({ autosave: { interval: 800 } });
    }
    for (const slug of ["strona-glowna", "o-nas", "voucher", "sklep"]) {
      const global = payload.globals.config.find((entry) => entry.slug === slug)!;
      expect(global.versions && global.versions.drafts, slug).toMatchObject({ autosave: { interval: 800 } });
    }
  });

  it("podgląd na żywo: telefon i komputer, tylko dokumenty ze stroną", () => {
    const live = payload.config.admin.livePreview!;
    expect(live.breakpoints).toEqual([
      { name: "telefon", label: "Telefon", width: 390, height: 844 },
      { name: "komputer", label: "Komputer", width: 1280, height: 800 },
    ]);
    expect([...(live.collections ?? [])].sort()).toEqual(["oferty", "paski", "podstrony-uslug", "realizacje"]);
    expect([...(live.globals ?? [])].sort()).toEqual(["o-nas", "sklep", "strona-glowna", "voucher"]);
    expect(typeof live.url).toBe("function");
  });
});
