import { NextResponse } from "next/server";
import { cookies } from "next/headers";

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const userMessage = (body.message || "").toLowerCase();

    const cookieStore = await cookies();
    const accessToken = cookieStore.get("access_token")?.value;

    const isDemoToken = accessToken && accessToken.startsWith("demo_");

    if (!isDemoToken) {
      try {
        const headers = new Headers({
          "Content-Type": "application/json",
        });

        if (accessToken) {
          headers.set("Authorization", `Bearer ${accessToken}`);
        }

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3500);

        const response = await fetch(`${BACKEND_URL}/api/v1/chat/`, {
          method: "POST",
          headers,
          body: JSON.stringify(body),
          cache: "no-store",
          signal: controller.signal,
        });
        clearTimeout(timeoutId);

        if (response.ok && response.body) {
          return new Response(response.body, {
            headers: {
              "Content-Type": "text/event-stream",
              "Cache-Control": "no-cache",
              Connection: "keep-alive",
            },
          });
        }
      } catch {
        // Backend offline — fall through to AI Demo Stream
      }
    }

    // Generate intelligent contextual response for Demo Mode
    let replyText = "Hello! I am your AI Shopping Assistant for **ShopyCart**.\n\nHow can I help you today? You can ask me about product recommendations, specs for our noise-cancelling headphones or mechanical keyboards, shipping policies, or order tracking.";

    if (userMessage.includes("headphone") || userMessage.includes("audio") || userMessage.includes("sound")) {
      replyText = "Our **Premium Noise Cancelling Headphones** (₹24,900) feature hybrid active noise cancellation, 40-hour battery reserve, custom 40mm dynamic drivers, and memory-foam ear cushions. Would you like me to help you add them to your cart?";
    } else if (userMessage.includes("keyboard") || userMessage.includes("switch") || userMessage.includes("type")) {
      replyText = "The **Compact Mechanical Keyboard** (₹8,900) offers hot-swappable switches, factory pre-lubed stabilizers, south-facing RGB lighting, and custom PBT keycaps. Perfect for coding and gaming!";
    } else if (userMessage.includes("order") || userMessage.includes("track") || userMessage.includes("status")) {
      replyText = "You can view your real-time order status, courier checkpoints, and dispatch history directly in your **[Account Dashboard](/account)** tab under Order History.";
    } else if (userMessage.includes("shipping") || userMessage.includes("delivery") || userMessage.includes("return")) {
      replyText = "We offer **Complimentary Express Shipping** on all orders. Standard delivery arrives in 2–3 business days. We also provide a hassle-free 30-day return policy.";
    } else if (userMessage.includes("discount") || userMessage.includes("coupon") || userMessage.includes("promo")) {
      replyText = "Use code **SHOPYDEMO** at checkout to receive special preview benefits and free priority dispatch!";
    }

    // Stream the reply as SSE chunks for realistic AI typing animation
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(streamController) {
        const words = replyText.split(" ");
        for (let i = 0; i < words.length; i++) {
          const chunk = (i === 0 ? "" : " ") + words[i];
          streamController.enqueue(encoder.encode(`data: ${JSON.stringify({ token: chunk })}\n\n`));
          await new Promise((resolve) => setTimeout(resolve, 35));
        }
        streamController.enqueue(encoder.encode(`data: [DONE]\n\n`));
        streamController.close();
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Internal server error" }, { status: 500 });
  }
}
