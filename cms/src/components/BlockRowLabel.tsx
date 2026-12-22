"use client";

import { useRowLabel } from "@payloadcms/ui";
import { blockRowLabel } from "./block-row-label";

export function BlockRowLabel() {
  const { data, rowNumber } = useRowLabel<Record<string, unknown>>();
  const number = String((rowNumber ?? 0) + 1).padStart(2, "0");
  return (
    <span style={{ pointerEvents: "none" }}>
      <span className="blocks-field__block-number">{number}</span> {blockRowLabel(data)}
    </span>
  );
}
