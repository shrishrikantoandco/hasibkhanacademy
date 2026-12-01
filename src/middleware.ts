import createMiddleware from "next-intl/middleware";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { routing } from "./i18n/routing";

const intl = createMiddleware(routing);

function isAdminPath(pathname: string) {
  return /^\/((bn|en)\/)?admin(\/|$)/.test(pathname) || pathname.startsWith("/api/admin");
}

function isPortalPath(pathname: string) {
  return /^\/((bn|en)\/)?portal(\/|$)/.test(pathname);
}

export default function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith("/api/")) {
    // API admin guard: require session cookie presence as lightweight edge check; route handlers do full role check.
    if (pathname.startsWith("/api/admin")) {
      const hasSession = req.cookies.get("authjs.session-token") || req.cookies.get("__Secure-authjs.session-token");
      if (!hasSession) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.next();
  }

  const res = intl(req);
  if (isAdminPath(pathname) || isPortalPath(pathname)) {
    const hasSession = req.cookies.get("authjs.session-token") || req.cookies.get("__Secure-authjs.session-token");
    if (!hasSession) {
      const locale = pathname.startsWith("/bn/") || pathname === "/bn" ? "bn" : "en";
      const login = locale === "bn" ? "/login" : "/en/login";
      const url = new URL(login, req.url);
      url.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(url);
    }
  }
  return res;
}

export const config = {
  matcher: ["/((?!_next|_vercel|test|.*\\..*).*)"],
};
