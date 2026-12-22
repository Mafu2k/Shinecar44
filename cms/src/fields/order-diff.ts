import type { SanitizedConfig } from "payload";

export function hideOrderInVersions(config: SanitizedConfig): SanitizedConfig {
  for (const collection of config.collections) {
    for (const field of collection.fields) {
      if (!("name" in field) || field.name !== "_order") continue;
      const admin = (field.admin ?? {}) as { components?: Record<string, unknown> };
      admin.components = { ...admin.components, Diff: "/components/HiddenDiff#HiddenDiff" };
      field.admin = admin;
    }
  }
  return config;
}
