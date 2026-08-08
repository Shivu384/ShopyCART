import { NextResponse } from "next/server";

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();

    const response = await fetch(`${BACKEND_URL}/api/v1/auth/login/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ username: email, email, password }),
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { error: data.error || data.detail || "Authentication failed" },
        { status: response.status }
      );
    }

    // Set secure HttpOnly cookies for access and refresh tokens
    const nextResponse = NextResponse.json({ success: true, user: data.user || null });
    
    // Cookie options: HttpOnly, secure in prod, sameSite lax, path /
    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax" as const,
      path: "/",
    };

    // Store tokens in cookies
    // Access token lifetime in settings is 60 minutes
    nextResponse.cookies.set("access_token", data.access, {
      ...cookieOptions,
      maxAge: 60 * 60, // 1 hour in seconds
    });

    // Refresh token lifetime is 7 days
    nextResponse.cookies.set("refresh_token", data.refresh, {
      ...cookieOptions,
      maxAge: 7 * 24 * 60 * 60, // 7 days in seconds
    });

    return nextResponse;
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Internal server error" }, { status: 500 });
  }
}
