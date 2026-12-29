import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verify, COOKIE } from "@/lib/auth";

export async function middleware(req: NextRequest) {
  const session = await verify(req.cookies.get(COOKIE)?.value);
  if (session) return NextResponse.next();

  const { pathname } = req.nextUrl;
  if (pathname.startsWith("/api/")) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const url = req.nextUrl.clone();
  url.pathname = "/login";
  return NextResponse.redirect(url);
}

// Protected areas. Public: /, /login, /api/login, /api/setup.
export const config = {
  matcher: [
    "/dashboard/:path*",
    "/api/stats",
    "/api/leads",
    "/api/leads/select",
    "/api/admins",
    "/api/password",
    "/api/jobs",
    "/api/jobs/:path*",
    "/api/drafts",
    "/api/drafts/:path*",
    "/api/settings",
    "/api/settings",
    "/api/activity",
    "/api/jobs-list",
    "/api/applications",
    "/api/applications/:path*",
    "/api/followups",
    "/api/replied",
    "/api/block",
    "/api/greeting",
    "/api/export",
  ],
};