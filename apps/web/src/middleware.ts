import { type NextRequest, NextResponse } from "next/server";

<<<<<<< HEAD
const PUBLIC_PATHS = ["/login", "/verify-email"];
=======
const PUBLIC_PATHS = ["/login", "/signup", "/onboarding", "/verify-email"];
>>>>>>> develop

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
<<<<<<< HEAD
    pathname.startsWith("/manifest")
=======
    pathname.startsWith("/manifest") ||
    pathname === "/logo.png"
>>>>>>> develop
  ) {
    return NextResponse.next();
  }

  // Redirect all unauthenticated requests to /login?returnTo=<pathname>
  const token = request.cookies.get("auth-token")?.value;
  if (!token) {
    const loginUrl = new URL("/login", request.url);
    if (pathname !== "/") loginUrl.searchParams.set("returnTo", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
