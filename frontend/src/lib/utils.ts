import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(price: number | string): string {
  const numericPrice = typeof price === "string" ? parseFloat(price) : price;
  if (isNaN(numericPrice)) return "₹0.00";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(numericPrice);
}

const PRODUCT_IMAGE_MAP: Record<string, string> = {
  headphone: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?q=80&w=800",
  backpack: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?q=80&w=800",
  keyboard: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?q=80&w=800",
  hoodie: "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?q=80&w=800",
  speaker: "https://images.unsplash.com/photo-1545454675-3531b543be5d?q=80&w=800",
  duffle: "https://images.unsplash.com/photo-1547949003-9792a18a2601?q=80&w=800",
  mouse: "https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?q=80&w=800",
  sneaker: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?q=80&w=800",
  wallet: "https://images.unsplash.com/photo-1627123424574-724758594e93?q=80&w=800",
  lamp: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?q=80&w=800",
  coffee: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?q=80&w=800",
  ear: "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?q=80&w=800",
  sweater: "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?q=80&w=800",
  watch: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?q=80&w=800",
};

export function getMediaUrl(path: string | null | undefined, productName?: string): string {
  if (!path || path.includes("pixel") || path.includes("placeholder")) {
    if (productName) {
      const lower = productName.toLowerCase();
      for (const [key, url] of Object.entries(PRODUCT_IMAGE_MAP)) {
        if (lower.includes(key)) return url;
      }
    }
    return "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?q=80&w=800";
  }

  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  
  const baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${baseUrl}${cleanPath}`;
}
