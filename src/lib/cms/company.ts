import { z } from "zod";
import { FALLBACK_COMPANY, mapEmbedUrl, type CompanyData } from "@/content/company";
import type { CmsResult } from "@/lib/cms/cache";
import { readCmsResource } from "@/lib/cms/global-reader";

export { FALLBACK_COMPANY, type CompanyData };

export const COMPANY_TAG = "dane-firmy";

export const COMPANY_QUERY = "/globals/dane-firmy?depth=0";

const DAYS = [
  { key: "pn", label: "pn", schema: "Monday" },
  { key: "wt", label: "wt", schema: "Tuesday" },
  { key: "sr", label: "śr", schema: "Wednesday" },
  { key: "cz", label: "czw", schema: "Thursday" },
  { key: "pt", label: "pt", schema: "Friday" },
  { key: "so", label: "sob", schema: "Saturday" },
  { key: "nd", label: "niedz.", schema: "Sunday" },
] as const;

const line = (max: number) => z.string().trim().min(1).max(max).optional().catch(undefined);

const phoneSchema = z
  .string()
  .transform((value) => value.replace(/[\s()-]/g, ""))
  .pipe(z.string().regex(/^(\+48)?\d{9}$/))
  .optional()
  .catch(undefined);

const hour = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const dayKey = z.enum(DAYS.map((day) => day.key));

const hoursRowSchema = z
  .object({ odDnia: dayKey, doDnia: dayKey, otwarcie: hour, zamkniecie: hour })
  .refine((row) => row.otwarcie < row.zamkniecie);

const socialUrl = (domain: string) =>
  z
    .url({ protocol: /^https$/, hostname: new RegExp(`^(.+\\.)?${domain}\\.com$`) })
    .max(200)
    .optional()
    .catch(undefined);

const companySchema = z.object({
  globalType: z.literal(COMPANY_TAG),
  telefon: phoneSchema,
  email: z.email().max(100).optional().catch(undefined),
  adres: z
    .object({
      ulica: line(80),
      ulicaKrotko: line(40),
      kodPocztowy: z.string().regex(/^\d{2}-\d{3}$/).optional().catch(undefined),
      miasto: line(40),
    })
    .optional()
    .catch(undefined),
  godziny: z.array(z.unknown()).optional().catch(undefined),
  social: z
    .object({ facebook: socialUrl("facebook"), instagram: socialUrl("instagram"), tiktok: socialUrl("tiktok") })
    .optional()
    .catch(undefined),
});

function toHours(raw: unknown): CompanyData["hours"] {
  const parsed = hoursRowSchema.safeParse(raw);
  if (!parsed.success) return [];
  const { odDnia, doDnia, otwarcie, zamkniecie } = parsed.data;
  const first = DAYS.findIndex((day) => day.key === odDnia);
  const range = DAYS.slice(first, DAYS.findIndex((day) => day.key === doDnia) + 1);
  if (range.length === 0) return [];
  const [start, end] = [range[0]!.label, range.at(-1)!.label];
  return [
    {
      days: range.length === 1 ? start : `${start}–${end}`,
      from: otwarcie,
      to: zamkniecie,
      dayOfWeek: range.map((day) => day.schema),
    },
  ];
}

const formatPhone = (value: string) => `+48 ${value.slice(-9).replace(/(\d{3})(\d{3})(\d{3})/, "$1 $2 $3")}`;

export function parseCompany(json: unknown): CompanyData | null {
  const parsed = companySchema.safeParse(json);
  if (!parsed.success) return null;
  const doc = parsed.data;
  const saved = Object.keys(json as object).some((key) => key === "telefon" || key === "email");
  if (!saved) return FALLBACK_COMPANY;

  const phone = doc.telefon ? formatPhone(doc.telefon) : FALLBACK_COMPANY.phone;
  const email = doc.email ?? FALLBACK_COMPANY.email;
  const street = doc.adres?.ulica ?? FALLBACK_COMPANY.address.street;
  const address = {
    street,
    streetShort: doc.adres?.ulicaKrotko ?? (doc.adres?.ulica ? street : FALLBACK_COMPANY.address.streetShort),
    postalCode: doc.adres?.kodPocztowy ?? FALLBACK_COMPANY.address.postalCode,
    city: doc.adres?.miasto ?? FALLBACK_COMPANY.address.city,
  };
  const social = Object.fromEntries(Object.entries(doc.social ?? {}).filter(([, url]) => url !== undefined));

  return {
    phone,
    phoneHref: `tel:${phone.replace(/ /g, "")}`,
    email,
    emailHref: `mailto:${email}`,
    address,
    hours: (doc.godziny ?? []).flatMap(toHours),
    social,
    mapEmbedUrl: mapEmbedUrl(address),
  };
}

export function formatHours(hours: CompanyData["hours"]): string[] {
  return hours.map(({ days, from, to }) => `${days} ${from}–${to}`);
}

export async function getCompanyDataCached(): Promise<CmsResult<CompanyData>> {
  "use cache";
  return readCmsResource({
    tag: COMPANY_TAG,
    path: COMPANY_QUERY,
    draftPath: `${COMPANY_QUERY}&draft=true`,
    snapshotKey: "dane-firmy",
    parse: parseCompany,
    fallback: FALLBACK_COMPANY,
  });
}

export async function getCompanyData(): Promise<CompanyData> {
  return (await getCompanyDataCached()).data;
}
