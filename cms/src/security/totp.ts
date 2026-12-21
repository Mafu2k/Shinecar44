type Env = Partial<Record<"NODE_ENV" | "TOTP_DISABLED", string>>;

export function totpDisabled(env: Env = process.env): boolean {
  const value = env.TOTP_DISABLED;
  if (!value) return false;
  if (env.NODE_ENV === "production") {
    throw new Error(
      "TOTP_DISABLED jest ustawione w produkcji. Kody TOTP muszą być włączone: usuń tę zmienną.",
    );
  }
  return value === "1";
}
