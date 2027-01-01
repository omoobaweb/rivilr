import { NextResponse, type NextRequest } from "next/server";
import { logEvent } from "@/lib/observability/logger.mjs";

const SESSION_COOKIE = "__session";

// Middleware adds observability metadata and performs an inexpensive cookie-presence
// redirect only. Protected handlers still verify Firebase sessions and tenant access.
export function middleware(request: NextRequest) {
  const startedAt = Date.now();
  const requestId = crypto.randomUUID();
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-request-id", requestId);
  const pathname = request.nextUrl.pathname;
  const protectedRoute = pathname.startsWith("/workspace") ||
    pathname.startsWith("/api/projects") || pathname.startsWith("/api/datasets");
  let response: NextResponse;
  if (protectedRoute && !request.cookies.get(SESSION_COOKIE)?.value) {
    if (pathname.startsWith("/api/")) {
      response = NextResponse.json({ error: "Authentication required.", code: "UNAUTHENTICATED" }, { status: 401 });
    } else {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.searchParams.set("next", pathname);
      response = NextResponse.redirect(loginUrl);
    }
  } else {
    response = NextResponse.next({ request: { headers: requestHeaders } });
  }
  response.headers.set("X-Request-Id", requestId);
  if (pathname.startsWith("/api/") && !pathname.startsWith("/api/health/live")) {
    logEvent(response.status >= 500 ? "error" : response.status >= 400 ? "warn" : "info", "request.completed", {
      requestId, method: request.method, route: pathname, status: response.status, durationMs: Date.now() - startedAt
    });
  }
  return response;
}

export const config = { matcher: ["/workspace/:path*", "/api/projects/:path*", "/api/datasets/:path*", "/api/health/:path*", "/api/public/:path*", "/((?!_next/static|_next/image|favicon.ico).*)"] };
