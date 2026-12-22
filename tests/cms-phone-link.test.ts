import { createElement, type ComponentProps } from "react";
import { renderToReadableStream } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const company = vi.hoisted(() => ({ getCompanyData: vi.fn() }));
vi.mock("@/lib/cms/company", () => company);
vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

import { CompanyDataProvider } from "@/components/company/CompanyDataProvider";
import { BarRotator } from "@/components/bars/BarRotator";
import { BlockButton } from "@/components/home/BlockButton";
import { FALLBACK_COMPANY } from "@/content/company";
import { parseBars } from "@/lib/cms/bars";
import { toCmsLink } from "@/lib/cms/link";

const CURRENT = { ...FALLBACK_COMPANY, phone: "+48 600 100 200", phoneHref: "tel:+48600100200" };
const STALE = { rodzaj: "telefon", url: "+48 111 222 333" };

async function html(element: Parameters<typeof renderToReadableStream>[0]) {
  const stream = await renderToReadableStream(element);
  await stream.allReady;
  return new Response(stream).text();
}

describe("link „Telefon do studia”", () => {
  it("nie zależy od numeru zapisanego przy linku", () => {
    const link = toCmsLink(STALE);
    expect(link).toEqual(toCmsLink({ rodzaj: "telefon" }));
    expect(link!.kind).toBe("telefon");
    expect(link!.href).not.toContain("111");
  });

  it("przycisk w bloku dzwoni pod numer z danych firmy", async () => {
    company.getCompanyData.mockResolvedValue(CURRENT);
    const out = await html(
      createElement(BlockButton, { link: toCmsLink(STALE)!, className: "btn", fallbackLabel: "Zadzwoń", place: "hero" }),
    );
    expect(out).toContain('href="tel:+48600100200"');
    expect(out).not.toContain("111222333");
  });

  it("pasek ogłoszeń dzwoni pod numer z danych firmy", async () => {
    const bars = parseBars({
      docs: [{ id: 1, tekst: "Zadzwoń po termin", link: STALE, updatedAt: "2026-12-01T10:00:00.000Z" }],
    });
    const out = await html(
      createElement(
        CompanyDataProvider,
        { value: CURRENT } as ComponentProps<typeof CompanyDataProvider>,
        createElement(BarRotator, { bars }),
      ),
    );
    expect(out).toContain('href="tel:+48600100200"');
    expect(out).not.toContain("111222333");
  });
});
