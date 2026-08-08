/**
 * ShopyCart API client with automatic JWT token attachment and 401 refresh logic.
 *
 * Design:
 *   - Client components: Request Next.js Route Handlers (e.g. /api/proxy/*) which automatically
 *     read/append the HttpOnly session cookies to the Django REST API request.
 *   - Server components: Read Next.js cookies() directly to attach Bearer tokens to backend requests.
 */

export interface ProductResponse {
  id: number;
  product_name: string;
  category: string;
  subcategory: string;
  price: number;
  desc: string;
  image: string;
  similarity_score?: number;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface CartItemResponse {
  id: number;
  product: ProductResponse;
  quantity: number;
  subtotal: number;
}

export interface CartResponse {
  id: number;
  items: CartItemResponse[];
  item_count: number;
  total: number;
  updated_at: string;
}

export interface OrderItem {
  id?: number;
  name: string;
  qty: number;
  price: number;
}

export interface OrderResponse {
  order_id: number;
  items_json: OrderItem[];
  amount: number;
  name: string;
  email: string;
  address1: string;
  address2: string;
  city: string;
  state: string;
  zip_code: string;
  phone: string;
  oid: string;
  amountpaid: string | null;
  paymentstatus: string;
  created_at: string;
  updates: Array<{
    update_id: number;
    update_desc: string;
    delivered: boolean;
    timestamp: string;
  }>;
}

export interface UserProfileResponse {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  date_joined: string;
}

// Read URL. On the client, this falls back to empty prefix to hit local route handlers proxy.
const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

/**
 * Custom fetch client. Handles base URL routing and content header defaults.
 */
async function fetcher(path: string, options: RequestInit = {}): Promise<any> {
  const isServer = typeof window === "undefined";
  let url = `${BACKEND_URL}${path}`;

  // If calling locally from client to proxy
  if (!isServer && path.startsWith("/api/")) {
    url = path; // relative to Next.js server proxy
  }

  const headers = new Headers(options.headers || {});
  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  // Server-side context: read HttpOnly token from cookies
  if (isServer) {
    try {
      const { cookies } = await import("next/headers");
      const cookieStore = await cookies();
      const token = cookieStore.get("access_token")?.value;
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }
    } catch {
      // cookies() helper can only be used inside Next.js request lifecycle
    }
  }

  const res = await fetch(url, { ...options, headers });

  // Handle Token Refresh on 401 (only on the client proxy context or route handler proxy)
  if (res.status === 401 && !isServer && !path.startsWith("/api/auth/")) {
    const refreshed = await attemptTokenRefreshClientSide();
    if (refreshed) {
      // Retry request
      return fetcher(path, options);
    }
  }

  if (!res.ok) {
    let errMsg = "An error occurred";
    try {
      const errorData = await res.json();
      errMsg = errorData.error || errorData.detail || JSON.stringify(errorData);
    } catch {
      // ignore
    }
    throw new Error(errMsg);
  }

  if (res.status === 204) return null;
  return res.json();
}

/**
 * Triggers a client-side call to Next.js auth endpoint to refresh the HttpOnly access token.
 */
async function attemptTokenRefreshClientSide(): Promise<boolean> {
  try {
    const refreshRes = await fetch("/api/auth/refresh", { method: "POST" });
    return refreshRes.ok;
  } catch {
    return false;
  }
}

// ── Exported API Methods ───────────────────────────────────────────────────

export const api = {
  // Products listing & detail
  products: {
    list: (params: Record<string, string | number> = {}): Promise<PaginatedResponse<ProductResponse>> => {
      const qs = new URLSearchParams(params as any).toString();
      return fetcher(`/api/v1/products/${qs ? `?${qs}` : ""}`, { cache: "no-store" });
    },
    get: (id: number): Promise<ProductResponse> => {
      return fetcher(`/api/v1/products/${id}/`, { cache: "no-store" });
    },
    semanticSearch: (query: string): Promise<ProductResponse[]> => {
      return fetcher(`/api/v1/products/semantic-search/?q=${encodeURIComponent(query)}`, { cache: "no-store" });
    },
    categories: (): Promise<Record<string, string[]>> => {
      return fetcher("/api/v1/products/categories/", { cache: "no-store" });
    },

  },
  
  // Cart operations (authenticated)
  cart: {
    get: (): Promise<CartResponse> => fetcher("/api/v1/cart/"),
    add: (productId: number, quantity: number = 1): Promise<CartResponse> =>
      fetcher("/api/v1/cart/add/", {
        method: "POST",
        body: JSON.stringify({ product_id: productId, quantity }),
      }),
    remove: (itemId: number): Promise<CartResponse> =>
      fetcher(`/api/v1/cart/${itemId}/remove/`, { method: "DELETE" }),
    update: (itemId: number, quantity: number): Promise<CartResponse> =>
      fetcher(`/api/v1/cart/${itemId}/update/`, {
        method: "PATCH",
        body: JSON.stringify({ quantity }),
      }),
    clear: (): Promise<any> => fetcher("/api/v1/cart/clear/", { method: "DELETE" }),
  },

  // Orders
  orders: {
    list: async (): Promise<OrderResponse[]> => {
      const data = await fetcher("/api/v1/orders/", { cache: "no-store" });
      if (data && Array.isArray(data.results)) {
        return data.results;
      }
      if (Array.isArray(data)) {
        return data;
      }
      return [];
    },
    get: (id: number): Promise<OrderResponse> => fetcher(`/api/v1/orders/${id}/`),
    create: (data: Omit<OrderResponse, "order_id" | "email" | "oid" | "amountpaid" | "paymentstatus" | "created_at" | "updates">): Promise<OrderResponse> =>
      fetcher("/api/v1/orders/", {
        method: "POST",
        body: JSON.stringify(data),
      }),
  },

  // Contact
  contact: {
    submit: (data: { name: string; email: string; desc: string; phonenumber: string }): Promise<any> =>
      fetcher("/api/v1/contact/", {
        method: "POST",
        body: JSON.stringify(data),
      }),
  },
};
