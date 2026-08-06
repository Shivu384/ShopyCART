import { NextResponse } from "next/server";
import { cookies } from "next/headers";

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

export async function POST() {
  try {
    const cookieStore = await cookies();
    const accessToken = cookieStore.get("access_token")?.value;
    const refreshToken = cookieStore.get("refresh_token")?.value;

    if (refreshToken && accessToken) {
      // Call Django logout endpoint to blacklist refresh token
      await fetch(`${BACKEND_URL}/api/v1/auth/logout/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ refresh: refreshToken }),
      }).catch(() => {
        // Silently fail backend call on timeout, still clear local cookies
      });
    }

    const nextResponse = NextResponse.json({ success: true });
    
    // Clear cookies by setting maxAge to 0
    const clearOptions = {
      path: "/",
      maxAge: 0,
      httpOnly: true,
      sameSite: "lax" as const,
      secure: process.env.NODE_ENV === "production",
    };

    nextResponse.cookies.set("access_token", "", clearOptions);
    nextResponse.cookies.set("refresh_token", "", clearOptions);

    return nextResponse;
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Internal server error" }, { status: 500 });
  }
}
