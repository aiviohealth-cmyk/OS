import { NextRequest, NextResponse } from "next/server";

const PUBLIC_PATHS = ["/login", "/verify-email"];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow public paths through
  if (PUBLIC_PATHS.some((p) => pathname.startsWith(p))) {
    return NextResponse.next();
  }

  // Allow Next.js internals and static assets
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    pathname.startsWith("/icons") ||
    pathname.startsWith("/manifest")
  ) {
    return NextResponse.next();
  }

  // Redirect root to login; protected pages redirect via client-side token check
  // The cookie-based check is intentionally lightweight — actual token validation
  // happens on the API. We just gate the UI to prevent credential-less page renders.
  const token = request.cookies.get("auth-token")?.value;
  if (!token && pathname === "/") {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
