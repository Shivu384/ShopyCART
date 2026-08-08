import type { Metadata } from "next";
import { Outfit, Playfair_Display } from "next/font/google";
import { AuthProvider } from "@/lib/auth-context";
import { ThemeProvider } from "@/components/ThemeProvider";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ChatWidget } from "@/components/chat/ChatWidget";
import "./globals.css";

// Load Google Fonts for clean editorial visual styling
const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-sans-dtc",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-serif-dtc",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ShopyCart — Curated DTC Essentials Store",
  description: "Curated modern essentials for everyday living. Bold typography, sustainable products, and fast delivery.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000"),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${outfit.variable} ${playfair.variable}`}>
      <body className="min-h-screen flex flex-col font-sans-dtc antialiased bg-warm-sand dark:bg-[#0F1713] text-foreground selection:bg-accent-dtc selection:text-white transition-colors duration-300">
        <ThemeProvider>
          <AuthProvider>
            <Header />
            <main id="main-content" className="flex-1 flex flex-col focus:outline-none">
              {children}
            </main>
            <Footer />
            <ChatWidget />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
