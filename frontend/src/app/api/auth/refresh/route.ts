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

    const response = await fetch(`${BACKEND_URL}/api/v1/auth/refresh/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ refresh: refreshToken }),
    });

    const data = await response.json();

    if (!response.ok) {
      // Clear expired cookies on failure
      const clearOptions = {
        path: "/",
        maxAge: 0,
        httpOnly: true,
        sameSite: "lax" as const,
        secure: process.env.NODE_ENV === "production",
      };
      
      const errorResponse = NextResponse.json(
        { error: "Token refresh failed" },
        { status: 401 }
      );
      errorResponse.cookies.set("access_token", "", clearOptions);
      errorResponse.cookies.set("refresh_token", "", clearOptions);
      return errorResponse;
    }

    const nextResponse = NextResponse.json({ success: true });
    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax" as const,
      path: "/",
    };

    // Store new access token
    nextResponse.cookies.set("access_token", data.access, {
      ...cookieOptions,
      maxAge: 60 * 60, // 1 hour
    });

    // If backend rotated refresh token, set new refresh cookie
    if (data.refresh) {
      nextResponse.cookies.set("refresh_token", data.refresh, {
        ...cookieOptions,
        maxAge: 7 * 24 * 60 * 60, // 7 days
      });
    }

    return nextResponse;
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Internal server error" }, { status: 500 });
  }
}
