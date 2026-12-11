export type AnalyticsEvent =
  | "phone_click"
  | "email_click"
  | "form_submit"
  | "calculator_quote"
  | "assistant_open"
  | "assistant_recommendation"
  | "shop_click";

type DataLayerHost = { dataLayer?: unknown[] };

export function track(event: AnalyticsEvent, params: Record<string, string | number> = {}): void {
  const host = (globalThis as { window?: DataLayerHost }).window;
  if (!host) return;
  host.dataLayer ??= [];
  host.dataLayer.push({ event, ...params });
}
