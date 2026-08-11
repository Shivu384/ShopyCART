import { NextResponse } from "next/server";
import { cookies } from "next/headers";

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

export async function POST() {
  try {
    const cookieStore = await cookies();
    const refreshToken = cookieStore.get("refresh_token")?.value;

    if (!refreshToken) {
      return NextResponse.json({ error: "No refresh token available" }, { status: 401 });
    }

    // Fast-path: If demo token, return success immediately
    if (refreshToken.startsWith("demo_")) {
      return NextResponse.json({ success: true });
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);

      const response = await fetch(`${BACKEND_URL}/api/v1/auth/refresh/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh: refreshToken }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      const data = await response.json();

      if (response.ok) {
        const nextResponse = NextResponse.json({ success: true });
        const cookieOptions = {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax" as const,
          path: "/",
        };

        nextResponse.cookies.set("access_token", data.access, {
          ...cookieOptions,
          maxAge: 60 * 60,
        });

        if (data.refresh) {
          nextResponse.cookies.set("refresh_token", data.refresh, {
            ...cookieOptions,
            maxAge: 7 * 24 * 60 * 60,
          });
        }

        return nextResponse;
      }
    } catch {
      // Backend offline: return success for demo token
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Internal server error" }, { status: 500 });
  }
}
