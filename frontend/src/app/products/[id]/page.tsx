import React from "react";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { api, ProductResponse } from "@/lib/api";
import { formatPrice, getMediaUrl } from "@/lib/utils";
import Image from "next/image";
import { ShieldCheck, Truck, RotateCcw } from "lucide-react";
import { ProductDetailClient } from "./ProductDetailClient";

// Mock database to fallback if backend has zero records
const MOCK_CATALOG: ProductResponse[] = [
  { id: 1, product_name: "Noise Cancelling Headphones", category: "Electronics", subcategory: "Audio", price: 24900, desc: "Experience pure audio with advanced active noise cancellation and high-fidelity sound. Features comfortable memory foam ear cups and a durable metal headband.", image: "" },
  { id: 2, product_name: "Canvas Backpack", category: "Fashion", subcategory: "Bags", price: 4500, desc: "Crafted from weather-resistant materials with modern compartments for daily commutes. Features dedicated padded laptop compartment.", image: "" },
  { id: 3, product_name: "Mechanical Keyboard", category: "Electronics", subcategory: "Keyboards", price: 8900, desc: "Tactile mechanical switches with pre-lubed stabilizers and keycaps for smooth typing.", image: "" },
  { id: 4, product_name: "Organic Cotton Hoodie", category: "Fashion", subcategory: "Clothing", price: 3200, desc: "Spun from 100% sustainable organic cotton loops for ultimate comfort.", image: "" },
  { id: 5, product_name: "Studio Reference Monitor Speakers", category: "Electronics", subcategory: "Audio", price: 34900, desc: "Flat frequency response studio monitors for audio engineers and music producers.", image: "" },
  { id: 6, product_name: "Waterproof Travel Duffle Bag", category: "Fashion", subcategory: "Bags", price: 6200, desc: "Expandable waterproof travel bag with separate shoe compartment.", image: "" },
];

interface PageProps {
  params: Promise<{ id: string }>;
}

async function getProduct(id: number): Promise<ProductResponse | null> {
  try {
    const res = await api.products.get(id);
    if (res) return res;
  } catch (err) {
    console.warn(`Product ID ${id} fetch failed. Trying mock fallback.`);
  }

  // Fallback
  return MOCK_CATALOG.find(p => p.id === id) || null;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const resolvedParams = await params;
  const productId = parseInt(resolvedParams.id);
  if (isNaN(productId)) return {};

  const product = await getProduct(productId);
  if (!product) return { title: "Product Not Found | ShopyCart" };

  return {
    title: `${product.product_name} | ShopyCart`,
    description: product.desc || `Buy ${product.product_name} online on ShopyCart.`,
    openGraph: {
      title: product.product_name,
      description: product.desc,
      images: [{ url: getMediaUrl(product.image, product.product_name) }],
    },
  };
}

export default async function ProductDetailPage({ params }: PageProps) {
  const resolvedParams = await params;
  const productId = parseInt(resolvedParams.id);

  if (isNaN(productId)) {
    notFound();
  }

  const product = await getProduct(productId);
  if (!product) {
    notFound();
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 font-sans-dtc">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-12 lg:gap-16">
        
        {/* Left: Product Image */}
        <div className="relative aspect-[4/5] bg-white border border-border-dtc overflow-hidden w-full max-w-xl mx-auto">
          <Image
            src={getMediaUrl(product.image, product.product_name)}
            alt={product.product_name}
            fill
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover"
            priority
            placeholder="blur"
            blurDataURL="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMCIgaGVpZ2h0PSIxMiI+PHJlY3Qgd2lkdGg9IjEwMCUiIGhlaWdodD0iMTAwJSIgZmlsbD0iI2YwZjBmMCIvPjwvc3ZnPg=="
          />
        </div>

        {/* Right: Details & Client Actions */}
        <div className="flex flex-col justify-between">
          <div className="space-y-6">
            
            {/* Category Breadcrumbs */}
            <div className="text-[10px] font-bold uppercase tracking-widest text-muted-dtc">
              <span className="hover:text-accent-dtc cursor-pointer">Catalog</span>
              <span className="mx-2 font-normal">/</span>
              <span className="hover:text-accent-dtc cursor-pointer">{product.category}</span>
              {product.subcategory && (
                <>
                  <span className="mx-2 font-normal">/</span>
                  <span className="hover:text-accent-dtc cursor-pointer">{product.subcategory}</span>
                </>
              )}
            </div>

            {/* Title & Price */}
            <div className="space-y-2">
              <h1 className="font-serif-dtc font-extrabold text-3xl sm:text-4xl text-neutral-900 leading-tight">
                {product.product_name}
              </h1>
              <p className="text-xl font-bold text-neutral-800">
                {formatPrice(product.price)}
              </p>
            </div>

            {/* Description */}
            <div className="border-t border-border-dtc pt-6">
              <h4 className="text-[10px] uppercase tracking-wider text-muted-dtc font-bold mb-3">
                Details
              </h4>
              <p className="text-sm text-neutral-700 leading-relaxed font-medium">
                {product.desc || "No description provided for this item."}
              </p>
            </div>

            {/* Client Add to Bag Action */}
            <ProductDetailClient product={product} />

          </div>

          {/* Store Promises (DTC trust badges) */}
          <div className="border-t border-border-dtc mt-12 pt-6 grid grid-cols-3 gap-4 text-center">
            <div className="space-y-2 flex flex-col items-center">
              <Truck className="w-5 h-5 text-accent-dtc stroke-[1.5]" />
              <span className="block text-[9px] uppercase font-bold tracking-wider">Free Delivery</span>
              <span className="block text-[8px] text-muted-dtc leading-none">For orders over ₹1,500</span>
            </div>
            <div className="space-y-2 flex flex-col items-center">
              <RotateCcw className="w-5 h-5 text-accent-dtc stroke-[1.5]" />
              <span className="block text-[9px] uppercase font-bold tracking-wider">30-Day Returns</span>
              <span className="block text-[8px] text-muted-dtc leading-none">No questions asked</span>
            </div>
            <div className="space-y-2 flex flex-col items-center">
              <ShieldCheck className="w-5 h-5 text-accent-dtc stroke-[1.5]" />
              <span className="block text-[9px] uppercase font-bold tracking-wider">Secure Checkout</span>
              <span className="block text-[8px] text-muted-dtc leading-none">Paytm verified safety</span>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
