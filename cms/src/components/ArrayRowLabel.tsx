"use client";

import { useRowLabel } from "@payloadcms/ui";

export function ArrayRowLabel({ name }: { name: string }) {
  const { rowNumber } = useRowLabel();
  return <span>{`${name} ${String((rowNumber ?? 0) + 1).padStart(2, "0")}`}</span>;
}
