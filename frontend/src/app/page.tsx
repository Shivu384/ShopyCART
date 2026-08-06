import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ShoppingBag, ShieldCheck, Sparkles, Award } from "lucide-react";
import { api, ProductResponse } from "@/lib/api";
import { ProductCard } from "@/components/product/ProductCard";
import { Button } from "@/components/ui/Button";

// Mock products used as failover fallback if backend is empty or offline
const MOCK_PRODUCTS: ProductResponse[] = [
  {
    id: 1,
    product_name: "Premium Noise Cancelling Headphones",
    category: "Electronics",
    subcategory: "Audio",
    price: 24900,
    desc: "Experience pure audio with advanced active noise cancellation and high-fidelity sound.",
    image: "/images/bgg.jpg", // placeholder
  },
  {
    id: 2,
    product_name: "Minimalist Durable Canvas Backpack",
    category: "Fashion",
    subcategory: "Bags",
    price: 4500,
    desc: "Crafted from weather-resistant materials with modern compartments for daily commutes.",
    image: "/images/logo.png", // placeholder
  },
  {
    id: 3,
    product_name: "Compact Mechanical Keyboard",
    category: "Electronics",
    subcategory: "Keyboards",
    price: 8900,
    desc: "Tactile mechanical switches with pre-lubed stabilizers and keycaps for smooth typing.",
    image: "/images/bgg.jpg", // placeholder
  },
  {
    id: 4,
    product_name: "Relaxed Fit Organic Cotton Hoodie",
    category: "Fashion",
    subcategory: "Clothing",
    price: 3200,
    desc: "Spun from 100% sustainable organic cotton loops for ultimate comfort.",
    image: "/images/logo.png", // placeholder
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
    <div className="w-full flex flex-col">
      {/* Editorial Hero Section */}
      <section className="relative bg-white border-b border-border-dtc py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          
          <div className="space-y-6">
            <span className="text-[10px] font-bold uppercase tracking-widest text-accent-dtc flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Curated Collections</span>
            </span>
            <h1 className="font-serif-dtc font-extrabold text-4xl sm:text-5xl lg:text-6xl text-neutral-900 leading-tight">
              Essentials designed for modern living.
            </h1>
            <p className="text-sm sm:text-base text-muted-dtc font-medium max-w-lg leading-relaxed">
              DTC brand showcasing minimalist products. Restrained design accents, premium sustainable materials, and local craftsmanship.
            </p>
            <div className="flex flex-wrap gap-4 pt-2">
              <Link href="/products">
                <Button variant="primary" size="lg" className="flex items-center gap-2">
                  <span>Shop Collection</span>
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
          <div className="relative aspect-[4/3] w-full bg-neutral-100 border border-border-dtc overflow-hidden">
            <Image
              src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?q=80&w=1200"
              alt="Premium DTC Fashion Showcase"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
              priority
            />
            <div className="absolute inset-0 bg-black/5" />
          </div>

        </div>
      </section>

      {/* Brand value statement banner */}
      <section className="bg-white border-b border-border-dtc py-10 font-sans-dtc">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 sm:grid-cols-3 gap-8 text-center sm:text-left">
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="p-3 bg-warm-sand border border-border-dtc text-accent-dtc">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs uppercase font-bold tracking-wider">Secure Payment</h4>
              <p className="text-[11px] text-muted-dtc mt-0.5">Paytm verified local checkout</p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="p-3 bg-warm-sand border border-border-dtc text-accent-dtc">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs uppercase font-bold tracking-wider">Premium Quality</h4>
              <p className="text-[11px] text-muted-dtc mt-0.5">Handpicked premium goods only</p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="p-3 bg-warm-sand border border-border-dtc text-accent-dtc">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs uppercase font-bold tracking-wider">Hassle Free Shipping</h4>
              <p className="text-[11px] text-muted-dtc mt-0.5">Trackable local deliveries</p>
            </div>
          </div>
        </div>
      </section>

      {/* Category Grid Section */}
      <section className="py-16 bg-warm-sand border-b border-border-dtc">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center sm:text-left space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-widest text-accent-dtc">
              Browse Categories
            </span>
            <h2 className="font-serif-dtc font-bold text-2xl sm:text-3xl">
              Shop by Department
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Electronics card */}
            <Link href="/products?category=Electronics" className="relative group aspect-[16/9] border border-border-dtc overflow-hidden cursor-pointer">
              <Image
                src="https://images.unsplash.com/photo-1546868871-7041f2a55e12?q=80&w=800"
                alt="Electronics department"
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover transition-transform duration-700 group-hover:scale-103"
              />
              <div className="absolute inset-0 bg-black/25 group-hover:bg-black/35 transition-colors duration-300" />
              <div className="absolute inset-0 p-6 flex flex-col justify-end text-white">
                <span className="text-[9px] uppercase tracking-widest font-bold opacity-85">Department</span>
                <h3 className="text-lg font-serif-dtc font-bold uppercase tracking-wide mt-1">Electronics</h3>
                <div className="flex items-center gap-1.5 mt-2 text-[10px] uppercase font-bold tracking-wider underline underline-offset-4">
                  <span>Explore Now</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>
            </Link>

            {/* Fashion card */}
            <Link href="/products?category=Fashion" className="relative group aspect-[16/9] border border-border-dtc overflow-hidden cursor-pointer">
              <Image
                src="https://images.unsplash.com/photo-1483985988355-763728e1935b?q=80&w=800"
                alt="Fashion department"
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover transition-transform duration-700 group-hover:scale-103"
              />
              <div className="absolute inset-0 bg-black/25 group-hover:bg-black/35 transition-colors duration-300" />
              <div className="absolute inset-0 p-6 flex flex-col justify-end text-white">
                <span className="text-[9px] uppercase tracking-widest font-bold opacity-85">Department</span>
                <h3 className="text-lg font-serif-dtc font-bold uppercase tracking-wide mt-1">Fashion</h3>
                <div className="flex items-center gap-1.5 mt-2 text-[10px] uppercase font-bold tracking-wider underline underline-offset-4">
                  <span>Explore Now</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* Featured Products SSR */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-center sm:text-left space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-accent-dtc">
                Selected Goods
              </span>
              <h2 className="font-serif-dtc font-bold text-2xl sm:text-3xl">
                Featured Products
              </h2>
            </div>
            <Link href="/products">
              <Button variant="outline" size="md" className="flex items-center gap-2">
                <span>View Catalog</span>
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
