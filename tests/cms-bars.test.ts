import { readdirSync, readFileSync } from "node:fs";
import { COMPANY_PHONE_HREF } from "@/content/company";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fixture from "./fixtures/cms-paski.json";

const cache = vi.hoisted(() => ({ cacheTag: vi.fn(), cacheLife: vi.fn() }));
vi.mock("next/cache", () => cache);
import {
  BAR_BOOT_SCRIPT,
  BAR_BOOT_STYLE_ID,
  BAR_REGION_ID,
  BAR_TIME_CLASS,
  COUNTDOWN_JS,
} from "@/components/bars/boot-script";
import { pruneDismissed, readDismissedKeys, rememberDismissed, type StorageLike } from "@/components/bars/dismissed";
import {
  BAR_HEIGHT_PX,
  BARS_QUERY,
  barDwellMs,
  barsForPath,
  dismissKey,
  dropEnded,
  fetchBars,
  formatCountdown,
  getBars,
  getBarsCached,
  parseBars,
  type Bar,
} from "@/lib/cms/bars";
import { STATIC_ROUTES } from "@/data/site";

type Doc = (typeof fixture.docs)[number];
const doc = (index: number): Doc => structuredClone(fixture.docs[index]!);
const list = (...docs: unknown[]) => ({ ...fixture, docs });

const bar = (overrides: Partial<Bar> = {}): Bar => ({
  id: "1",
  version: "2026-12-21T13:56:38.833Z",
  text: "Rabat 10% na pranie tapicerki",
  href: null,
  icon: "brak",
  color: "czerwony",
  animation: "brak",
  speed: "normalne",
  countdown: false,
  startsAt: null,
  endsAt: null,
  paths: "all",
  dismissible: true,
  ...overrides,
});

beforeEach(() => {
  vi.stubEnv("CMS_URL", "https://panel.shinecar44.pl");
  vi.stubEnv("CMS_API_KEY", "klucz-testowy");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("parseBars", () => {
  it("mapuje paski z panelu w kolejności z listy", () => {
    const bars = parseBars(fixture);
    expect(bars.map((b) => b.id)).toEqual(["1", "2", "3", "4", "5"]);
    expect(bars[0]).toEqual({
      id: "1",
      version: "2026-12-21T13:56:38.833Z",
      text: "Rabat 10% na pranie tapicerki do końca tygodnia",
      href: "/uslugi",
      icon: "procent",
      color: "czerwony",
      animation: "przewijanie",
      speed: "wolne",
      countdown: false,
      startsAt: null,
      endsAt: null,
      paths: "all",
      dismissible: true,
    });
  });

  it("telefon wskazuje na numer firmy, a odliczanie wymaga końca", () => {
    const [, voucher, ceramic] = parseBars(fixture);
    expect(voucher).toMatchObject({
      href: COMPANY_PHONE_HREF,
      countdown: true,
      endsAt: "2026-12-23T18:06:36.633Z",
      paths: ["/", "/voucher"],
    });
    expect(ceramic).toMatchObject({ href: null, color: "grafit", animation: "pulsowanie", dismissible: false });

    const noEnd = { ...doc(1), do: null };
    expect(parseBars(list(noEnd))[0]!.countdown).toBe(false);
  });

  it("adres https zostaje bez zmian", () => {
    expect(parseBars(fixture)[3]!.href).toBe("https://sklep.shinecar44.pl/");
  });

  it("odrzuca pasek z adresem javascript:", () => {
    const unsafe = doc(3);
    unsafe.link.url = "javascript:alert(1)";
    expect(parseBars(list(unsafe, doc(0))).map((b) => b.id)).toEqual(["1"]);
  });

  it("niepoprawna podstrona usuwa tylko link, a telefon nie zależy od wpisanego numeru", () => {
    const phone = doc(1);
    phone.link.url = "zadzwoń do nas";
    const page = doc(0);
    page.link.sciezka = "//obcy.example";
    const [a, b] = parseBars(list(phone, page));
    expect(a).toMatchObject({ id: "2", href: COMPANY_PHONE_HREF });
    expect(b).toMatchObject({ id: "1", href: null });
  });

  it("oferta daje adres strony oferty i okno będące częścią wspólną dat paska i oferty", () => {
    const offerBar = parseBars(fixture)[4]!;
    expect(offerBar).toMatchObject({
      href: "/oferty/rabat-20-na-pranie-tapicerki-do-niedzieli",
      startsAt: "2026-12-21T07:00:00.000Z",
      endsAt: "2026-12-27T22:59:00.000Z",
      countdown: true,
      paths: ["/oferty"],
    });

    const openBar = { ...doc(4), od: null, do: null };
    expect(parseBars(list(openBar))[0]).toMatchObject({
      startsAt: "2026-12-21T07:00:00.000Z",
      endsAt: "2026-12-27T22:59:00.000Z",
    });
  });

  it("pomija pasek z ofertą, której strona nie widzi (sam numer, null albo zły adres)", () => {
    const unpublished = doc(4);
    (unpublished.link as { oferta: unknown }).oferta = 3;
    const missing = doc(4);
    (missing.link as { oferta: unknown }).oferta = null;
    const badSlug = doc(4);
    badSlug.link.oferta!.adres = "Zły adres";
    expect(parseBars(list(unpublished, missing, badSlug, doc(0))).map((b) => b.id)).toEqual(["1"]);
  });

  it("pomija pasek ze złą datą, bez daty zmiany albo bez tekstu", () => {
    const badDate = { ...doc(0), do: "jutro" };
    const noVersion = { ...doc(0), updatedAt: null };
    const noText = { ...doc(0), tekst: "   " };
    expect(parseBars(list(badDate, noVersion, noText, doc(2))).map((b) => b.id)).toEqual(["3"]);
  });

  it("pomija pasek z id albo datą zmiany spoza ścisłego formatu (trafiają do atrybutów dla skryptu)", () => {
    const spacedVersion = { ...doc(0), updatedAt: "Mon Dec 21 2026 13:56:38 (CET)" };
    const oddId = { ...doc(0), id: "1 2" };
    const fraction = { ...doc(0), id: 1.5 };
    expect(parseBars(list(spacedVersion, oddId, fraction, doc(2))).map((b) => b.id)).toEqual(["3"]);
  });

  it("„tylko wybrane” bez stron nie pokazuje się nigdzie, a nieznane wartości dostają domyślne", () => {
    const nowhere = { ...doc(0), gdzie: "wybrane", strony: [] };
    const odd = { ...doc(0), id: 9, kolor: "rozowy", animacja: "wybuch", tempo: null, ikona: null, zamykany: null };
    const bars = parseBars(list(nowhere, odd));
    expect(bars).toHaveLength(1);
    expect(bars[0]).toMatchObject({
      id: "9",
      color: "czerwony",
      animation: "przewijanie",
      speed: "normalne",
      icon: "brak",
      dismissible: true,
    });
  });

  it("zwraca pustą listę dla odpowiedzi w złym kształcie", () => {
    expect(parseBars(null)).toEqual([]);
    expect(parseBars({ errors: [] })).toEqual([]);
  });
});

describe("fetchBars i getBars", () => {
  const FIXTURE_NOW = new Date("2026-12-22T12:00:00Z");
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(FIXTURE_NOW);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("pyta o opublikowane paski z ofertami (depth=1) w kolejności z panelu", async () => {
    const fetchMock = vi.fn(async () => Response.json(fixture));
    vi.stubGlobal("fetch", fetchMock);
    expect(await fetchBars()).toHaveLength(5);
    const [url] = fetchMock.mock.calls[0] as unknown as [string];
    expect(url).toBe(`https://panel.shinecar44.pl/api${BARS_QUERY}`);
    expect(BARS_QUERY).toContain("where[_status][equals]=published");
    expect(BARS_QUERY).toContain("sort=_order");
    expect(BARS_QUERY).toContain("depth=1");
  });

  it("getBars: paski z cache oznaczonego tagiem paski", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json(fixture)));
    expect((await getBars()).map((b) => b.id)).toEqual(["1", "2", "3", "4", "5"]);
    expect(cache.cacheTag).toHaveBeenCalledWith("paski");
  });

  it("awaria panelu bez migawki: wpis w cache to brak pasków z krótkim czasem życia, a nie błąd", async () => {
    const failures = [
      vi.fn(async () => { throw new TypeError("fetch failed"); }),
      vi.fn(async () => Response.json({ errors: [] }, { status: 500 })),
      vi.fn(async () => Response.json({ message: "?" })),
    ];
    for (const failure of failures) {
      vi.stubGlobal("fetch", failure);
      cache.cacheLife.mockClear();
      await expect(fetchBars()).rejects.toThrow();
      expect(await getBarsCached()).toEqual({ data: [], source: "zapas" });
      expect(cache.cacheLife).toHaveBeenLastCalledWith({ stale: 60, revalidate: 30, expire: 300 });
      expect(await getBars()).toEqual([]);
    }
  });

  it("bez skonfigurowanego panelu (CMS_URL, CMS_API_KEY) to stan, nie awaria: brak pasków bez błędu", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("CMS_URL", "");
    await expect(fetchBars()).resolves.toEqual([]);
    await expect(getBarsCached()).resolves.toEqual({ data: [], source: "zapas" });
    vi.stubEnv("CMS_URL", "https://panel.shinecar44.pl");
    vi.stubEnv("CMS_API_KEY", "");
    await expect(getBarsCached()).resolves.toEqual({ data: [], source: "zapas" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("pusta lista z panelu to brak pasków, a nie awaria", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ ...fixture, docs: [] })));
    await expect(getBarsCached()).resolves.toEqual({ data: [], source: "panel" });
  });

  it("paski, które już się skończyły, nie trafiają do cache (ani do HTML bez JavaScriptu)", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json(fixture)));
    vi.setSystemTime(new Date("2026-12-24T00:00:00Z"));
    expect((await getBarsCached()).data.map((b) => b.id)).toEqual(["1", "3", "4", "5"]);
    vi.setSystemTime(new Date("2026-12-28T00:00:00Z"));
    expect((await getBarsCached()).data.map((b) => b.id)).toEqual(["1", "3", "4"]);
  });
});

describe("dropEnded", () => {
  it("zostawia paski bez końca i te, które jeszcze trwają (koniec włącznie)", () => {
    const now = new Date("2026-12-22T12:00:00Z");
    const open = bar({ id: "a", endsAt: null });
    const later = bar({ id: "b", endsAt: "2026-12-22T12:00:00.000Z" });
    const ended = bar({ id: "c", endsAt: "2026-12-22T11:59:59.999Z" });
    const notStarted = bar({ id: "d", startsAt: "2026-12-30T00:00:00.000Z", endsAt: "2026-12-31T00:00:00.000Z" });
    expect(dropEnded([open, later, ended, notStarted], now)).toEqual([open, later, notStarted]);
  });
});

describe("barsForPath", () => {
  const now = new Date("2026-12-22T12:00:00Z");

  it("„/oferty” obejmuje strony pojedynczych ofert, a „/” tylko stronę główną", () => {
    const offers = bar({ id: "o", paths: ["/oferty"] });
    const home = bar({ id: "h", paths: ["/"] });
    expect(barsForPath([offers, home], "/oferty/voucher-podarunkowy", now)).toEqual([offers]);
    expect(barsForPath([offers, home], "/oferty", now)).toEqual([offers]);
    expect(barsForPath([offers, home], "/kontakt", now)).toEqual([]);
    expect(barsForPath([offers, home], "/", now)).toEqual([home]);
    expect(barsForPath([offers], "/ofertyx", now)).toEqual([]);
  });

  it("pasek na całej stronie pasuje wszędzie", () => {
    const all = bar();
    expect(barsForPath([all], "/kalkulator", now)).toEqual([all]);
  });

  it("pomija pasek po końcu i przed początkiem", () => {
    const ended = bar({ id: "a", endsAt: "2026-12-22T11:59:59Z" });
    const future = bar({ id: "b", startsAt: "2026-12-22T12:00:01Z" });
    const current = bar({ id: "c", startsAt: "2026-12-22T00:00:00Z", endsAt: "2026-12-22T12:00:00Z" });
    expect(barsForPath([ended, future, current], "/", now)).toEqual([current]);
  });

  it("koniec „niedziela 23:59” w Polsce (22:59Z) widać o 22:58Z, o 23:00Z już nie", () => {
    const sunday = bar({ endsAt: "2026-12-27T22:59:00.000Z" });
    expect(barsForPath([sunday], "/", new Date("2026-12-27T22:58:00Z"))).toHaveLength(1);
    expect(barsForPath([sunday], "/", new Date("2026-12-27T23:00:00Z"))).toHaveLength(0);
  });
});

describe("dismissKey i zapamiętane zamknięcia", () => {
  it("klucz zmienia się po zmianie treści paska (version = updatedAt)", () => {
    const before = bar();
    const after = bar({ version: "2026-12-22T09:00:00.000Z" });
    expect(dismissKey(before)).toBe("pasek:1:2026-12-21T13:56:38.833Z");
    expect(dismissKey(after)).not.toBe(dismissKey(before));
  });

  const memoryStorage = (): StorageLike & { data: Map<string, string> } => {
    const data = new Map<string, string>();
    return {
      data,
      get length() {
        return data.size;
      },
      key: (i) => [...data.keys()][i] ?? null,
      getItem: (k) => data.get(k) ?? null,
      setItem: (k, v) => void data.set(k, v),
      removeItem: (k) => void data.delete(k),
    };
  };

  it("zamknięty pasek zostaje zamknięty, a po zmianie treści wraca", () => {
    const storage = memoryStorage();
    storage.setItem("cookie-consent", "x");
    const old = bar();
    expect(rememberDismissed(storage, dismissKey(old))).toBe(true);
    expect(readDismissedKeys(storage)).toEqual([dismissKey(old)]);

    const edited = bar({ version: "2026-12-22T09:00:00.000Z" });
    expect(readDismissedKeys(storage)).not.toContain(dismissKey(edited));

    pruneDismissed(storage, [edited]);
    expect([...storage.data.keys()]).toEqual(["cookie-consent"]);
  });

  it("nie usuwa zamknięć pasków, których teraz nie ma na liście", () => {
    const storage = memoryStorage();
    rememberDismissed(storage, "pasek:7:2026-12-01T00:00:00.000Z");
    pruneDismissed(storage, [bar()]);
    expect(readDismissedKeys(storage)).toEqual(["pasek:7:2026-12-01T00:00:00.000Z"]);
  });

  it("wyłączona pamięć przeglądarki (Safari prywatnie) nie psuje strony", () => {
    const broken: StorageLike = {
      length: 1,
      key: () => {
        throw new Error("SecurityError");
      },
      getItem: () => {
        throw new Error("SecurityError");
      },
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
      removeItem: () => {
        throw new Error("SecurityError");
      },
    };
    expect(readDismissedKeys(broken)).toEqual([]);
    expect(rememberDismissed(broken, "pasek:1:x")).toBe(false);
    expect(() => pruneDismissed(broken, [bar()])).not.toThrow();
    expect(readDismissedKeys(null)).toEqual([]);
  });
});

describe("formatCountdown", () => {
  it("pokazuje dni i godziny, godziny i minuty albo same minuty", () => {
    expect(formatCountdown(2 * 86400e3 + 4 * 3600e3 + 5e3)).toBe("2 dni 4 h");
    expect(formatCountdown(86400e3 + 3600e3)).toBe("1 dzień 1 h");
    expect(formatCountdown(3 * 3600e3 + 12 * 60e3)).toBe("3 h 12 min");
    expect(formatCountdown(59 * 60e3)).toBe("59 min");
    expect(formatCountdown(20e3)).toBe("1 min");
    expect(formatCountdown(0)).toBe("");
    expect(formatCountdown(-5)).toBe("");
  });
});

describe("barDwellMs", () => {
  it("przewijany pasek zostaje na jedno pełne przejście tekstu, pozostałe 6 s", () => {
    expect(barDwellMs(bar({ animation: "przewijanie", speed: "wolne" }), false)).toBe(40_000);
    expect(barDwellMs(bar({ animation: "przewijanie", speed: "szybkie" }), false)).toBe(15_000);
    expect(barDwellMs(bar({ animation: "przenikanie" }), false)).toBe(6_000);
    expect(barDwellMs(bar({ animation: "przewijanie" }), true)).toBe(6_000);
  });

  it("wysokość paska to 40 px", () => {
    expect(BAR_HEIGHT_PX).toBe(40);
  });
});

describe("skrypt przed pierwszym malowaniem", () => {
  type FakeBar = Record<string, string | undefined>;
  type FakeStyle = { id?: string; textContent?: string };
  const NOW = Date.parse("2026-12-22T12:00:00Z");
  const HOUR = 3_600_000;

  const run = (bars: FakeBar[] | null, stored: string[] = [], storageThrows = false) => {
    const head: FakeStyle[] = [];
    const region = bars && { children: bars.map((attrs) => ({ getAttribute: (n: string) => attrs[n] ?? null })) };
    const document = {
      getElementById: (id: string) => (id === BAR_REGION_ID ? region : null),
      createElement: () => ({}) as FakeStyle,
      head: { appendChild: (el: FakeStyle) => head.push(el) },
    };
    const window = {
      get localStorage() {
        if (storageThrows) throw new Error("SecurityError");
        return { getItem: (k: string) => (stored.includes(k) ? "1" : null) };
      },
    };
    vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
    try {
      new Function("document", "window", BAR_BOOT_SCRIPT)(document, window);
    } finally {
      vi.useRealTimers();
    }
    expect(head.every((el) => el.id === BAR_BOOT_STYLE_ID)).toBe(true);
    return head.map((el) => el.textContent).join("");
  };

  const at = (ms: number) => String(NOW + ms);
  const plain = (key: string, attrs: FakeBar = {}): FakeBar => ({ "data-klucz": key, ...attrs });

  it("nic nie zmienia, gdy pierwszy pasek jest aktywny i nie ma odliczania", () => {
    expect(run([plain("pasek:1:a"), plain("pasek:2:b")])).toBe("");
    expect(run(null)).toBe("");
  });

  it("gdy wszystkie paski są zamknięte albo poza oknem, zdejmuje rezerwację wysokości", () => {
    const css = run(
      [plain("pasek:1:a"), plain("pasek:2:b", { "data-od": at(HOUR) }), plain("pasek:3:c", { "data-do": at(-1) })],
      ["pasek:1:a"],
    );
    expect(css).toContain(":root{--bar-h:0px!important}");
    expect(css).toContain("#paski{display:none}");
  });

  it("pokazuje pierwszy pasek, który jest w oknie i nie jest zamknięty", () => {
    const css = run(
      [plain("pasek:1:a"), plain("pasek:2:b", { "data-od": at(1) }), plain("pasek:3:c", { "data-do": at(0) })],
      ["pasek:1:a"],
    );
    expect(css).toBe("#paski>.bar{display:none!important}#paski>.bar:nth-child(3){display:flex!important}");
  });

  it("wpisuje czas odliczania wybranego paska, liczony jak formatCountdown", () => {
    const end = 2 * 86400e3 + 4 * HOUR + 5e3;
    const css = run([plain("pasek:1:a", { "data-do": at(end), "data-odliczanie": "1" })]);
    expect(css).toBe(`#paski>.bar:nth-child(1) .${BAR_TIME_CLASS}::after{content:"${formatCountdown(end)}"}`);
    expect(css).toContain("2 dni 4 h");
  });

  it("wyłączona pamięć przeglądarki pomija tylko zamknięcia", () => {
    expect(run([plain("pasek:1:a", { "data-do": at(-5) }), plain("pasek:2:b")], ["pasek:2:b"], true)).toBe(
      "#paski>.bar{display:none!important}#paski>.bar:nth-child(2){display:flex!important}",
    );
  });

  it("formatowanie w skrypcie daje to samo co formatCountdown", () => {
    const scriptFormat = new Function(`return ${COUNTDOWN_JS}`)() as (ms: number) => string;
    const samples = [-1, 0, 1, 59_999, 60_000, 61_000, 3_599_999, 3_600_000, 86_399_999, 86_400_000, 90_061_000];
    for (let ms = 0; ms < 9 * 86400e3; ms += 977_777) samples.push(ms);
    for (const ms of samples) expect(scriptFormat(ms)).toBe(formatCountdown(ms));
  });
});

describe("bar-animations.css", () => {
  const site = readFileSync(new URL("../src/app/bar-animations.css", import.meta.url), "utf8");
  const panel = readFileSync(new URL("../cms/src/components/bar-animations.css", import.meta.url), "utf8");
  const keyframes = (css: string) => css.match(/@keyframes [\w-]+ \{[\s\S]*?\n\}/g) ?? [];

  it("strona i panel mają ten sam plik, więc podgląd w panelu wygląda jak strona", () => {
    expect(site).toBe(panel);
  });

  it("bloki @keyframes są identyczne", () => {
    expect(keyframes(site).map((block) => block.split(" ")[1])).toEqual([
      "bar-marquee",
      "bar-fade-in",
      "bar-slide-in",
      "bar-pulse",
    ]);
    expect(keyframes(site)).toEqual(keyframes(panel));
  });
});

describe("lista podstron w bazie panelu", () => {
  it("migracje panelu znają dokładnie podstrony z STATIC_ROUTES", () => {
    const dir = new URL("../cms/src/migrations/", import.meta.url);
    const latest = readdirSync(dir).filter((file) => file.endsWith(".json")).sort().at(-1);
    expect(latest, "brak migracji panelu w cms/src/migrations").toBeDefined();
    const snapshot = JSON.parse(readFileSync(new URL(latest!, dir), "utf8")) as {
      enums: Record<string, { values: string[] }>;
    };
    const routes = [...new Set<string>([...STATIC_ROUTES, "/oferty"])];
    for (const name of ["enum_paski_strony", "enum_paski_link_sciezka", "enum__paski_v_version_strony", "enum__paski_v_version_link_sciezka"]) {
      expect(snapshot.enums[`public.${name}`]?.values, `${name}: STATIC_ROUTES zmieniło się bez migracji panelu`).toEqual(routes);
    }
  });
});
