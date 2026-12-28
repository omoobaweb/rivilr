import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE = "__session";

// Middleware only checks cookie presence. Every protected page/API verifies
// the Firebase session and organisation membership again on the server.
export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const protectedRoute = pathname.startsWith("/workspace") ||
    pathname.startsWith("/api/projects") || pathname.startsWith("/api/datasets");
  if (!protectedRoute) return NextResponse.next();
  if (request.cookies.get(SESSION_COOKIE)?.value) return NextResponse.next();
  if (pathname.startsWith("/api/")) return NextResponse.json({ error: "Authentication required.", code: "UNAUTHENTICATED" }, { status: 401 });
  const loginUrl = request.nextUrl.clone();
  loginUrl.pathname = "/login";
  loginUrl.searchParams.set("next", pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = { matcher: ["/workspace/:path*", "/api/projects/:path*", "/api/datasets/:path*"] };
