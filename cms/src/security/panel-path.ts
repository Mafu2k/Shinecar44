export function panelPath(): string {
  const value = (process.env.PANEL_PATH ?? "").trim();
  const normalized = value.replace(/\/+$/, "");
  if (!normalized) {
    throw new Error("Brak PANEL_PATH: ustaw ścieżkę panelu, np. /studio-lokalny.");
  }
  if (!normalized.startsWith("/")) {
    throw new Error("PANEL_PATH musi zaczynać się od ukośnika, np. /studio-lokalny.");
  }
  if (normalized.toLowerCase() === "/admin") {
    throw new Error("PANEL_PATH nie może być równy /admin.");
  }
  return normalized;
}
