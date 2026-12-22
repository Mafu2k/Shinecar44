"use client";

import { RefreshRouteOnSave } from "@payloadcms/live-preview-react";
import { useRouter } from "next/navigation";
import { useCallback } from "react";

export function RefreshOnSave({ serverURL }: { serverURL: string }) {
  const router = useRouter();
  const refresh = useCallback(() => router.refresh(), [router]);
  return <RefreshRouteOnSave refresh={refresh} serverURL={serverURL} />;
}
