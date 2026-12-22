"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { installUploadDownscale } from "./upload-downscale";

export const DOWNSCALE_STATUS_TEXT = "Zmniejszam zdjęcie…";

const visible: CSSProperties = {
  position: "fixed",
  left: "50%",
  bottom: "calc(1.5rem + env(safe-area-inset-bottom, 0px))",
  transform: "translateX(-50%)",
  zIndex: 1000,
  padding: "0.75rem 1.25rem",
  borderRadius: "var(--style-radius-m, 6px)",
  background: "var(--theme-elevation-800, #222)",
  color: "var(--theme-elevation-0, #fff)",
  fontSize: "1rem",
  boxShadow: "0 4px 16px rgba(0, 0, 0, 0.25)",
};

const hidden: CSSProperties = {
  position: "absolute",
  width: 1,
  height: 1,
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
};

export function UploadDownscaleProvider({ children }: { children?: ReactNode }) {
  const [busy, setBusy] = useState(false);

  useEffect(() => installUploadDownscale(window, setBusy), []);

  return (
    <>
      {children}
      <div role="status" aria-live="polite" style={busy ? visible : hidden}>
        {busy ? DOWNSCALE_STATUS_TEXT : ""}
      </div>
    </>
  );
}
