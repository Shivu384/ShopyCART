import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  // Guard account and checkout pages
  const isProtectedPath = pathname.startsWith("/account") || pathname.startsWith("/checkout");

  if (isProtectedPath) {
    const accessToken = request.cookies.get("access_token")?.value;
    const refreshToken = request.cookies.get("refresh_token")?.value;

    // Redirect to login if user session is missing
    if (!accessToken && !refreshToken) {
      const loginUrl = new URL("/auth/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

// Map matches to intercept paths efficiently
export const config = {
  matcher: ["/account/:path*", "/checkout/:path*"],
};
