import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ShoppingBag, ShieldCheck, Sparkles, Award } from "lucide-react";
import { api, ProductResponse } from "@/lib/api";
import { ProductCard } from "@/components/product/ProductCard";
import { Button } from "@/components/ui/Button";

const MOCK_PRODUCTS: ProductResponse[] = [
  {
    id: 1,
    product_name: "Premium Noise Cancelling Headphones",
    category: "Electronics",
    subcategory: "Audio",
    price: 24900,
    desc: "Experience pure audio with advanced active noise cancellation and high-fidelity sound.",
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?q=80&w=800",
  },
  {
    id: 2,
    product_name: "Minimalist Durable Canvas Backpack",
    category: "Fashion",
    subcategory: "Bags",
    price: 4500,
    desc: "Crafted from weather-resistant materials with modern compartments for daily commutes.",
    image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?q=80&w=800",
  },
  {
    id: 3,
    product_name: "Compact Mechanical Keyboard",
    category: "Electronics",
    subcategory: "Keyboards",
    price: 8900,
    desc: "Tactile mechanical switches with pre-lubed stabilizers and keycaps for smooth typing.",
    image: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?q=80&w=800",
  },
  {
    id: 4,
    product_name: "Relaxed Fit Organic Cotton Hoodie",
    category: "Fashion",
    subcategory: "Clothing",
    price: 3200,
    desc: "Spun from 100% sustainable organic cotton loops for ultimate comfort.",
    image: "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?q=80&w=800",
  },
];

async function getFeaturedProducts(): Promise<ProductResponse[]> {
  try {
    const res = await api.products.list({ page_size: 4 });
    if (res && res.results && res.results.length > 0) {
      return res.results;
    }
  } catch (err) {
    console.warn("Failed to fetch featured products from backend. Using mock fallback.", err);
  }
  return MOCK_PRODUCTS;
}

export default async function HomePage() {
  const featuredProducts = await getFeaturedProducts();

  return (
    <div className="w-full flex flex-col font-sans-dtc text-foreground transition-colors">
      {/* Editorial Hero Section */}
      <section className="relative bg-white dark:bg-[#16221C] border-b border-border-dtc dark:border-neutral-800 py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          
          <div className="space-y-6">
            <span className="text-[10px] font-bold uppercase tracking-widest text-accent-dtc dark:text-emerald-400 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Curated DTC Collection</span>
            </span>
            <h1 className="font-serif-dtc font-extrabold text-4xl sm:text-5xl lg:text-6xl leading-tight">
              Essentials designed for modern living.
            </h1>
            <p className="text-sm sm:text-base text-muted-dtc dark:text-neutral-400 font-medium max-w-lg leading-relaxed">
              Elevated DTC brand showcasing minimalist products. Restrained design accents, sustainable materials, and local craftsmanship.
            </p>
            <div className="flex flex-wrap gap-4 pt-2">
              <Link href="/products">
                <Button variant="primary" size="lg" className="flex items-center gap-2">
                  <span>Explore Collection</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link href="/products?category=Electronics">
                <Button variant="outline" size="lg">
                  Explore Electronics
                </Button>
              </Link>
            </div>
          </div>

          {/* Hero visual grid */}
          <div className="relative aspect-[4/3] w-full bg-neutral-100 dark:bg-[#0F1713] border border-border-dtc dark:border-neutral-800 overflow-hidden shadow-md">
            <Image
              src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?q=80&w=1200"
              alt="Premium DTC Fashion & Essentials Showcase"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
              priority
            />
            <div className="absolute inset-0 bg-black/10" />
          </div>

        </div>
      </section>

      {/* Brand value statement banner */}
      <section className="bg-white dark:bg-[#16221C] border-b border-border-dtc dark:border-neutral-800 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 sm:grid-cols-3 gap-8 text-center sm:text-left">
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="p-3 bg-warm-sand dark:bg-[#0F1713] border border-border-dtc dark:border-neutral-800 text-accent-dtc dark:text-emerald-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs uppercase font-bold tracking-wider">Verified Security</h4>
              <p className="text-[11px] text-muted-dtc dark:text-neutral-400 mt-0.5">Paytm & SSL encrypted checkout</p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="p-3 bg-warm-sand dark:bg-[#0F1713] border border-border-dtc dark:border-neutral-800 text-accent-dtc dark:text-emerald-400">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs uppercase font-bold tracking-wider">Premium Guarantee</h4>
              <p className="text-[11px] text-muted-dtc dark:text-neutral-400 mt-0.5">Crafted with sustainable materials</p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="p-3 bg-warm-sand dark:bg-[#0F1713] border border-border-dtc dark:border-neutral-800 text-accent-dtc dark:text-emerald-400">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs uppercase font-bold tracking-wider">Trackable Dispatch</h4>
              <p className="text-[11px] text-muted-dtc dark:text-neutral-400 mt-0.5">Fast local & express delivery</p>
            </div>
          </div>
        </div>
      </section>

      {/* Category Tile Navigation Grid Section */}
      <section className="py-16 bg-warm-sand dark:bg-[#0F1713] border-b border-border-dtc dark:border-neutral-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center sm:text-left space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-widest text-accent-dtc dark:text-emerald-400">
              Browse Departments
            </span>
            <h2 className="font-serif-dtc font-bold text-2xl sm:text-3xl">
              Curated Categories
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Electronics department tile */}
            <Link href="/products?category=Electronics" className="relative group aspect-[16/9] border border-border-dtc dark:border-neutral-800 overflow-hidden cursor-pointer shadow-sm">
              <Image
                src="https://images.unsplash.com/photo-1546868871-7041f2a55e12?q=80&w=800"
                alt="Electronics category thumbnail"
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover transition-transform duration-700 group-hover:scale-103"
              />
              <div className="absolute inset-0 bg-black/30 group-hover:bg-black/40 transition-colors duration-300" />
              <div className="absolute inset-0 p-6 flex flex-col justify-end text-white">
                <span className="text-[9px] uppercase tracking-widest font-bold opacity-90">Department</span>
                <h3 className="text-xl font-serif-dtc font-bold uppercase tracking-wide mt-1">Electronics</h3>
                <div className="flex items-center gap-1.5 mt-2 text-[10px] uppercase font-bold tracking-wider underline underline-offset-4">
                  <span>Explore Electronics</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>
            </Link>

            {/* Fashion department tile */}
            <Link href="/products?category=Fashion" className="relative group aspect-[16/9] border border-border-dtc dark:border-neutral-800 overflow-hidden cursor-pointer shadow-sm">
              <Image
                src="https://images.unsplash.com/photo-1483985988355-763728e1935b?q=80&w=800"
                alt="Fashion category thumbnail"
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover transition-transform duration-700 group-hover:scale-103"
              />
              <div className="absolute inset-0 bg-black/30 group-hover:bg-black/40 transition-colors duration-300" />
              <div className="absolute inset-0 p-6 flex flex-col justify-end text-white">
                <span className="text-[9px] uppercase tracking-widest font-bold opacity-90">Department</span>
                <h3 className="text-xl font-serif-dtc font-bold uppercase tracking-wide mt-1">Fashion Apparel</h3>
                <div className="flex items-center gap-1.5 mt-2 text-[10px] uppercase font-bold tracking-wider underline underline-offset-4">
                  <span>Explore Apparel</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* Featured Products SSR */}
      <section className="py-16 bg-white dark:bg-[#16221C]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-center sm:text-left space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-accent-dtc dark:text-emerald-400">
                Handpicked Goods
              </span>
              <h2 className="font-serif-dtc font-bold text-2xl sm:text-3xl">
                Featured Products
              </h2>
            </div>
            <Link href="/products">
              <Button variant="outline" size="md" className="flex items-center gap-2">
                <span>View Full Catalog</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </div>

          {/* Product grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

    </div>
  );
}
