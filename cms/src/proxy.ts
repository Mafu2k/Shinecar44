import { NextResponse, type NextRequest } from "next/server";
import { panelPath } from "./security/panel-path";

function notFoundResponse() {
  return new NextResponse(null, { status: 404 });
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/_next/")) return NextResponse.next();

  let panel: string;
  try {
    panel = panelPath();
  } catch {
    return notFoundResponse();
  }

  const allowed =
    pathname === panel || pathname.startsWith(`${panel}/`) || pathname.startsWith("/api/");
  if (!allowed) return notFoundResponse();

  const headers = new Headers(request.headers);
  headers.set("x-pathname", pathname);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("x-pathname", pathname);
  return response;
}

export const config = {
  matcher: "/:path*",
};
