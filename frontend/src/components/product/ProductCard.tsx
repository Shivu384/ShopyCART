"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Plus, Sparkles } from "lucide-react";
import { ProductResponse } from "@/lib/api";
import { useCartStore } from "@/lib/store";
import { useAuth } from "@/lib/auth-context";
import { formatPrice, getMediaUrl } from "@/lib/utils";
import { ImageWithFallback } from "../ui/ImageWithFallback";

interface ProductCardProps {
  product: ProductResponse;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addToCart } = useCartStore();
  const { isAuthenticated } = useAuth();

  const handleQuickAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    await addToCart(product, 1, isAuthenticated);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="group relative bg-white dark:bg-[#16221C] border border-border-dtc dark:border-neutral-800 flex flex-col font-sans-dtc h-full transition-all duration-300 hover:shadow-md text-foreground"
    >
      {/* Product Image */}
      <Link href={`/products/${product.id}`} className="block relative aspect-[4/5] overflow-hidden bg-neutral-100 dark:bg-[#0F1713] cursor-pointer">
        <ImageWithFallback
          src={getMediaUrl(product.image, product.product_name)}
          alt={product.product_name}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          className="object-cover transition-transform duration-700 group-hover:scale-105"
        />

        {/* AI Semantic Similarity Match Badge */}
        {product.similarity_score !== undefined && product.similarity_score !== null && (
          <div 
            className="absolute top-3 left-3 bg-gradient-to-r from-emerald-800 to-accent-dtc text-white font-bold text-[9px] tracking-wider uppercase px-2.5 py-1 shadow-md z-10 select-none flex items-center gap-1.5"
            title="Semantic Similarity Match score"
          >
            <Sparkles className="w-3 h-3 text-amber-300 animate-pulse" />
            <span>{Math.round(product.similarity_score * 100)}% Match</span>
          </div>
        )}
        
        {/* Quick Add overlay button */}
        <button
          onClick={handleQuickAdd}
          className="absolute bottom-3 right-3 bg-primary dark:bg-emerald-500 text-primary-foreground dark:text-neutral-950 p-2.5 rounded-none shadow-lg opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300 hover:bg-accent-dtc hover:text-white cursor-pointer z-10 focus:opacity-100 focus:translate-y-0"
          aria-label={`Add ${product.product_name} to cart`}
          title={`Add ${product.product_name} to bag`}
        >
          <Plus className="w-4 h-4" />
        </button>
      </Link>

      {/* Details */}
      <div className="p-4 flex-1 flex flex-col justify-between border-t border-border-dtc dark:border-neutral-800">
        <div>
          <span className="text-[9px] font-bold uppercase tracking-widest text-muted-dtc dark:text-neutral-400">
            {product.category}
          </span>
          <Link href={`/products/${product.id}`} className="block mt-1 hover:text-accent-dtc dark:hover:text-emerald-400 transition-colors cursor-pointer">
            <h3 className="text-xs uppercase tracking-wide font-semibold line-clamp-1">
              {product.product_name}
            </h3>
          </Link>
        </div>
        
        <div className="mt-3 flex items-center justify-between">
          <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
            {formatPrice(product.price)}
          </span>
          {product.subcategory && (
            <span className="text-[9px] uppercase tracking-wider text-muted-dtc dark:text-neutral-400 font-medium">
              {product.subcategory}
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
}
