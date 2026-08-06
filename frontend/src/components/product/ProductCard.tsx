"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { Plus } from "lucide-react";
import { ProductResponse } from "@/lib/api";
import { useCartStore } from "@/lib/store";
import { useAuth } from "@/lib/auth-context";
import { formatPrice, getMediaUrl } from "@/lib/utils";

interface ProductCardProps {
  product: ProductResponse;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addToCart } = useCartStore();
  const { isAuthenticated } = useAuth();

  const handleQuickAdd = async (e: React.MouseEvent) => {
    e.preventDefault(); // prevent navigation to detail page
    e.stopPropagation();
    await addToCart(product, 1, isAuthenticated);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="group relative bg-white border border-border-dtc flex flex-col font-sans-dtc h-full transition-all duration-300 hover:shadow-md"
    >
      {/* Product Image */}
      <Link href={`/products/${product.id}`} className="block relative aspect-[4/5] overflow-hidden bg-neutral-100 cursor-pointer">
        <Image
          src={getMediaUrl(product.image)}
          alt={product.product_name}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          className="object-cover transition-transform duration-700 group-hover:scale-105"
          placeholder="blur"
          // Minimal SVG data URL blur placeholder
          blurDataURL="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMCIgaGVpZ2h0PSIxMiI+PHJlY3Qgd2lkdGg9IjEwMCUiIGhlaWdodD0iMTAwJSIgZmlsbD0iI2YwZjBmMCIvPjwvc3ZnPg=="
        />
        
        {/* Quick Add overlay button */}
        <button
          onClick={handleQuickAdd}
          className="absolute bottom-4 right-4 bg-primary text-primary-foreground p-2.5 rounded-none shadow-lg opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-350 hover:bg-accent-dtc hover:text-white cursor-pointer z-10"
          title="Quick Add to Bag"
        >
          <Plus className="w-4 h-4" />
        </button>
      </Link>

      {/* Details */}
      <div className="p-4 flex-1 flex flex-col justify-between border-t border-border-dtc">
        <div>
          <span className="text-[9px] font-bold uppercase tracking-widest text-muted-dtc">
            {product.category}
          </span>
          <Link href={`/products/${product.id}`} className="block mt-1 hover:text-accent-dtc transition-colors cursor-pointer">
            <h3 className="text-xs uppercase tracking-wide font-semibold line-clamp-1">
              {product.product_name}
            </h3>
          </Link>
        </div>
        
        <div className="mt-3 flex items-center justify-between">
          <span className="text-xs font-bold text-neutral-800">
            {formatPrice(product.price)}
          </span>
          {product.subcategory && (
            <span className="text-[9px] uppercase tracking-wider text-muted-dtc font-medium">
              {product.subcategory}
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
}
