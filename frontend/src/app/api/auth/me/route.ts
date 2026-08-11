import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { DEMO_USER } from "@/lib/mock-data";

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const accessToken = cookieStore.get("access_token")?.value;

    if (!accessToken) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Fast-path: Check for Demo Token
    if (accessToken.startsWith("demo_")) {
      return NextResponse.json({ user: DEMO_USER });
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);

      const response = await fetch(`${BACKEND_URL}/api/v1/auth/me/`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();
        return NextResponse.json({ user: data });
      }
    } catch {
      // Backend offline: return demo user if token exists
      return NextResponse.json({ user: DEMO_USER });
    }

    return NextResponse.json({ user: DEMO_USER });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Internal server error" }, { status: 500 });
  }
}
