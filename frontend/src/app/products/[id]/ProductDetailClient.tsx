"use client";

import React, { useState } from "react";
import { Plus, Minus, ShoppingBag } from "lucide-react";
import { ProductResponse } from "@/lib/api";
import { useCartStore } from "@/lib/store";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/Button";

interface ProductDetailClientProps {
  product: ProductResponse;
}

export function ProductDetailClient({ product }: ProductDetailClientProps) {
  const [quantity, setQuantity] = useState(1);
  const [isAdding, setIsAdding] = useState(false);
  const { addToCart } = useCartStore();
  const { isAuthenticated } = useAuth();

  const handleIncrement = () => setQuantity((prev) => prev + 1);
  const handleDecrement = () => setQuantity((prev) => (prev > 1 ? prev - 1 : 1));

  const handleAddToBag = async () => {
    setIsAdding(true);
    try {
      await addToCart(product, quantity, isAuthenticated);
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <div className="space-y-6 pt-6 border-t border-border-dtc">
      
      {/* Quantity Selector */}
      <div className="space-y-2">
        <label className="block text-[10px] uppercase tracking-wider text-muted-dtc font-bold">
          Quantity
        </label>
        <div className="flex items-center border border-border-dtc w-32 bg-warm-sand">
          <button
            onClick={handleDecrement}
            className="p-2.5 hover:text-accent-dtc transition-colors cursor-pointer"
            disabled={quantity <= 1}
          >
            <Minus className="w-4 h-4" />
          </button>
          <span className="flex-1 text-center text-xs font-semibold select-none">
            {quantity}
          </span>
          <button
            onClick={handleIncrement}
            className="p-2.5 hover:text-accent-dtc transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Action CTA Button */}
      <Button
        variant="primary"
        size="lg"
        className="w-full flex items-center justify-center gap-2.5 py-4"
        onClick={handleAddToBag}
        isLoading={isAdding}
      >
        <ShoppingBag className="w-4 h-4" />
        <span>Add to Bag</span>
      </Button>

    </div>
  );
}
