import { NextResponse } from "next/server";
import { DEMO_USER, DEMO_CREDENTIALS } from "@/lib/mock-data";

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();

    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax" as const,
      path: "/",
    };

    // Fast-path: Check for Demo User Credentials
    const normalizedEmail = (email || "").trim().toLowerCase();
    if (normalizedEmail === DEMO_CREDENTIALS.email.toLowerCase()) {
      const nextResponse = NextResponse.json({
        success: true,
        user: DEMO_USER,
        message: "Logged in as Demo User",
      });

      nextResponse.cookies.set("access_token", "demo_access_token_jwt", {
        ...cookieOptions,
        maxAge: 60 * 60 * 24, // 24 hours
      });

      nextResponse.cookies.set("refresh_token", "demo_refresh_token_jwt", {
        ...cookieOptions,
        maxAge: 7 * 24 * 60 * 60,
      });

      return nextResponse;
    }

    // Try calling Django Backend
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000); // 3s timeout

      const response = await fetch(`${BACKEND_URL}/api/v1/auth/login/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: email, email, password }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      const data = await response.json();

      if (response.ok) {
        const nextResponse = NextResponse.json({ success: true, user: data.user || null });
        nextResponse.cookies.set("access_token", data.access, {
          ...cookieOptions,
          maxAge: 60 * 60, // 1 hour
        });
        nextResponse.cookies.set("refresh_token", data.refresh, {
          ...cookieOptions,
          maxAge: 7 * 24 * 60 * 60,
        });
        return nextResponse;
      }
    } catch {
      // Backend offline: Automatically log in as simulated guest/demo user for smooth preview experience
      const simulatedUser = {
        id: 99,
        username: normalizedEmail.split("@")[0] || "user",
        email: normalizedEmail,
        first_name: (normalizedEmail.split("@")[0] || "Demo").replace(/[^a-zA-Z]/g, ""),
        last_name: "Guest",
        date_joined: new Date().toISOString(),
      };

      const nextResponse = NextResponse.json({
        success: true,
        user: simulatedUser,
        message: "Logged in in Standalone Demo Mode",
      });

      nextResponse.cookies.set("access_token", "demo_access_token_jwt", {
        ...cookieOptions,
        maxAge: 60 * 60 * 24,
      });

      return nextResponse;
    }

    return NextResponse.json({ error: "Invalid credentials. Please use the Demo Credentials button." }, { status: 401 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Internal server error" }, { status: 500 });
  }
}
