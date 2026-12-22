import { draftMode } from "next/headers";
import { redirect } from "next/navigation";
import { cmsPreviewConfigured, previewSecret } from "@/lib/cms/client";
import { checkPreviewLink } from "@/lib/cms/preview";
import {
  expiredPreviewResponse,
  invalidPreviewResponse,
  notConfiguredPreviewResponse,
} from "@/lib/cms/preview-response";

export async function GET(request: Request) {
  const secret = previewSecret();
  if (!secret || !cmsPreviewConfigured()) return notConfiguredPreviewResponse();
  const link = checkPreviewLink(new URL(request.url).searchParams, secret);
  if (link === null) return invalidPreviewResponse();
  const draft = await draftMode();
  if (link.expired) {
    if (draft.isEnabled) redirect(link.path);
    return expiredPreviewResponse();
  }
  draft.enable();
  redirect(link.path);
}
