import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Standard utility to conditionally combine Tailwind CSS classes using clsx and tailwind-merge.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Formats a numeric price into a currency string (Indian Rupees - ₹).
 */
export function formatPrice(price: number | string): string {
  const numericPrice = typeof price === "string" ? parseFloat(price) : price;
  if (isNaN(numericPrice)) return "₹0.00";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0, // usually retail price in INR has no decimals in standard DTC
  }).format(numericPrice);
}

/**
 * Generates absolute media URLs (fallback to relative if already absolute or if media is missing).
 */
export function getMediaUrl(path: string | null | undefined): string {
  if (!path) return "/placeholder-product.png";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  
  const baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";
  // remove double slashes if any
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${baseUrl}${cleanPath}`;
}
