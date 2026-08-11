import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  MOCK_PRODUCTS,
  MOCK_CATEGORIES,
  MOCK_ORDERS,
  DEMO_USER,
} from "@/lib/mock-data";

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
  const routePath = resolvedParams.route.join("/");
  const urlObj = new URL(request.url);
  const searchParams = urlObj.searchParams;

  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;

  // Check if we can proxy to Django backend
  const isDemoToken = accessToken && accessToken.startsWith("demo_");

  if (!isDemoToken) {
    try {
      const url = `${BACKEND_URL}/api/v1/${routePath}/${searchParams.toString() ? `?${searchParams.toString()}` : ""}`;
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
          body = await request.blob();
        } catch {
          // no body
        }
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);

      const response = await fetch(url, {
        method,
        headers,
        body,
        cache: "no-store",
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (response.ok) {
        if (response.status === 204) {
          return new Response(null, { status: 204 });
        }
        const responseHeaders = new Headers();
        const responseContentType = response.headers.get("content-type");
        if (responseContentType) {
          responseHeaders.set("content-type", responseContentType);
        }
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
      }
    } catch {
      // Backend offline or unreachable — seamlessly fall through to Demo Mock Responses
    }
  }

  // ───────────────────────────────────────────────────────────────────────────
  // STANDALONE DEMO MOCK RESPONSES (Zero Backend Required)
  // ───────────────────────────────────────────────────────────────────────────

  // 1. Categories
  if (routePath.includes("categories")) {
    return NextResponse.json(MOCK_CATEGORIES);
  }

  // 2. Semantic Search
  if (routePath.includes("semantic-search")) {
    const q = (searchParams.get("q") || "").toLowerCase();
    const matches = MOCK_PRODUCTS.filter(
      (p) =>
        p.product_name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.subcategory.toLowerCase().includes(q) ||
        p.desc.toLowerCase().includes(q)
    );
    return NextResponse.json(matches.length > 0 ? matches : MOCK_PRODUCTS.slice(0, 4));
  }

  // 3. Products List or Detail
  if (routePath.startsWith("products")) {
    const segments = routePath.split("/").filter(Boolean);
    const lastSeg = segments[segments.length - 1];
    const maybeId = parseInt(lastSeg);

    // Detail: /products/<id>/
    if (!isNaN(maybeId)) {
      const product = MOCK_PRODUCTS.find((p) => p.id === maybeId) || MOCK_PRODUCTS[0];
      return NextResponse.json(product);
    }

    // List: /products/
    let filtered = [...MOCK_PRODUCTS];
    const category = searchParams.get("category");
    const subcategory = searchParams.get("subcategory");
    const search = searchParams.get("search");
    const minPrice = searchParams.get("min_price");
    const maxPrice = searchParams.get("max_price");
    const ordering = searchParams.get("ordering");

    if (category) {
      filtered = filtered.filter((p) => p.category.toLowerCase() === category.toLowerCase());
    }
    if (subcategory) {
      filtered = filtered.filter((p) => p.subcategory.toLowerCase() === subcategory.toLowerCase());
    }
    if (search) {
      const q = search.toLowerCase();
      filtered = filtered.filter(
        (p) => p.product_name.toLowerCase().includes(q) || p.desc.toLowerCase().includes(q)
      );
    }
    if (minPrice) {
      filtered = filtered.filter((p) => p.price >= parseFloat(minPrice));
    }
    if (maxPrice) {
      filtered = filtered.filter((p) => p.price <= parseFloat(maxPrice));
    }
    if (ordering === "price") {
      filtered.sort((a, b) => a.price - b.price);
    } else if (ordering === "-price") {
      filtered.sort((a, b) => b.price - a.price);
    }

    return NextResponse.json({
      count: filtered.length,
      next: null,
      previous: null,
      results: filtered,
    });
  }

  // 4. Orders
  if (routePath.startsWith("orders")) {
    if (method === "POST") {
      try {
        const body = await request.json();
        const newOrder = {
          order_id: Math.floor(1000 + Math.random() * 9000),
          oid: `ORD-2026-${Math.floor(1000 + Math.random() * 9000)}`,
          amount: body.amt || 24900,
          amountpaid: String(body.amt || 24900),
          paymentstatus: "PAID",
          created_at: new Date().toISOString(),
          name: body.name || DEMO_USER.first_name + " " + DEMO_USER.last_name,
          email: body.email || DEMO_USER.email,
          address1: body.address1 || "742 Evergreen Terrace",
          address2: body.address2 || "",
          city: body.city || "Springfield",
          state: body.state || "Oregon",
          zip_code: body.zip_code || "97477",
          phone: body.phone || "+1 555-0199",
          items_json: typeof body.itemsJson === "string" ? JSON.parse(body.itemsJson) : (body.itemsJson || []),
          updates: [
            {
              update_id: 1,
              update_desc: "Order confirmed in Standalone Demo Mode. Payment verified.",
              delivered: false,
              timestamp: new Date().toISOString(),
            },
          ],
        };
        return NextResponse.json(newOrder, { status: 201 });
      } catch {
        return NextResponse.json(MOCK_ORDERS[0], { status: 201 });
      }
    }

    // GET /orders/
    return NextResponse.json({
      count: MOCK_ORDERS.length,
      next: null,
      previous: null,
      results: MOCK_ORDERS,
    });
  }

  // 5. Auth Me
  if (routePath.includes("auth/me")) {
    return NextResponse.json(DEMO_USER);
  }

  // 6. Cart
  if (routePath.startsWith("cart")) {
    return NextResponse.json({
      id: 1,
      items: [],
      item_count: 0,
      total: 0,
      updated_at: new Date().toISOString(),
    });
  }

  // 7. Contact
  if (routePath.includes("contact")) {
    return NextResponse.json({
      success: true,
      message: "Thank you! Your feedback has been received.",
    });
  }

  return NextResponse.json({ success: true, mode: "demo" });
}
