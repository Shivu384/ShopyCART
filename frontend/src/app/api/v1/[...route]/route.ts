import { NextResponse } from "next/server";
import { cookies } from "next/headers";

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

// Catch-all route handler to proxy client-side API traffic to the Django backend
export async function GET(request: Request, { params }: { params: Promise<{ route: string[] }> }) {
  return handleProxy(request, await params, "GET");
}

export async function POST(request: Request, { params }: { params: Promise<{ route: string[] }> }) {
  return handleProxy(request, await params, "POST");
}

export async function PUT(request: Request, { params }: { params: Promise<{ route: string[] }> }) {
  return handleProxy(request, await params, "PUT");
}

export async function PATCH(request: Request, { params }: { params: Promise<{ route: string[] }> }) {
  return handleProxy(request, await params, "PATCH");
}

export async function DELETE(request: Request, { params }: { params: Promise<{ route: string[] }> }) {
  return handleProxy(request, await params, "DELETE");
}

async function handleProxy(
  request: Request,
  resolvedParams: { route: string[] },
  method: string
) {
  try {
    const routePath = resolvedParams.route.join("/");
    const searchParams = new URL(request.url).searchParams.toString();
    const url = `${BACKEND_URL}/api/v1/${routePath}/${searchParams ? `?${searchParams}` : ""}`;

    const cookieStore = await cookies();
    const accessToken = cookieStore.get("access_token")?.value;

    const headers = new Headers();
    if (accessToken) {
      headers.set("Authorization", `Bearer ${accessToken}`);
    }

    const contentType = request.headers.get("content-type");
    if (contentType) {
      headers.set("content-type", contentType);
    }

    let body: any = null;
    if (["POST", "PUT", "PATCH"].includes(method)) {
      try {
        body = await request.blob(); // read body as generic binary blob
      } catch {
        // no body
      }
    }

    const response = await fetch(url, {
      method,
      headers,
      body,
      cache: "no-store",
    });

    // Check for 401 response and handle cookies logic if needed, but client intercepts and calls refresh itself
    
    const responseHeaders = new Headers();
    const responseContentType = response.headers.get("content-type");
    if (responseContentType) {
      responseHeaders.set("content-type", responseContentType);
    }

    if (response.status === 204) {
      return new Response(null, { status: 204 });
    }

    // Try reading response body
    let responseBody: any = null;
    try {
      responseBody = await response.blob();
    } catch {
      // ignore
    }

    return new Response(responseBody, {
      status: response.status,
      headers: responseHeaders,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Internal server error proxying request" }, { status: 500 });
  }
}
