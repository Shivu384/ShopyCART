"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ShoppingBag, Trash2, Plus, Minus } from "lucide-react";
import { useCartStore } from "@/lib/store";
import { useAuth } from "@/lib/auth-context";
import { formatPrice, getMediaUrl } from "@/lib/utils";
import { Button } from "@/components/ui/Button";

export default function CartPage() {
  const { items, updateQuantity, removeFromCart, getTotal, clearCart } = useCartStore();
  const { isAuthenticated } = useAuth();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 font-sans-dtc">
      
      {/* Title */}
      <div className="border-b border-border-dtc pb-6 mb-8 flex justify-between items-end">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-accent-dtc">
            Shopping Bag
          </span>
          <h1 className="font-serif-dtc font-extrabold text-3xl sm:text-4xl text-neutral-900 mt-1">
            Your Selection
          </h1>
        </div>
        {items.length > 0 && (
          <button
            onClick={() => clearCart(isAuthenticated)}
            className="text-xs uppercase tracking-wider text-red-500 hover:text-red-700 font-bold hover:underline cursor-pointer"
          >
            Clear Bag
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="text-center py-24 bg-white border border-border-dtc max-w-2xl mx-auto">
          <ShoppingBag className="w-12 h-12 text-neutral-300 mx-auto mb-4 stroke-1" />
          <p className="text-sm font-medium uppercase tracking-wider text-muted-dtc">
            Your shopping bag is currently empty
          </p>
          <p className="text-xs text-neutral-400 mt-1 max-w-xs mx-auto">
            Fill it with curated essentials for modern everyday living.
          </p>
          <Link href="/products" className="inline-block mt-6">
            <Button variant="primary" size="md" className="flex items-center gap-2">
              <span>Start Shopping</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 items-start">
          
          {/* Items Table / List */}
          <div className="lg:col-span-2 space-y-4">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex flex-col sm:flex-row gap-4 p-5 bg-white border border-border-dtc items-start sm:items-center justify-between"
              >
                {/* Product Info Block */}
                <div className="flex gap-4 items-center">
                  <div className="relative w-16 h-20 bg-neutral-100 flex-shrink-0">
                    <Image
                      src={getMediaUrl(item.product.image)}
                      alt={item.product.product_name}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  </div>
                  <div>
                    <span className="text-[9px] font-bold uppercase tracking-widest text-muted-dtc">
                      {item.product.category}
                    </span>
                    <Link href={`/products/${item.product.id}`} className="block hover:text-accent-dtc cursor-pointer">
                      <h3 className="text-xs uppercase tracking-wide font-semibold mt-0.5">
                        {item.product.product_name}
                      </h3>
                    </Link>
                    <span className="block sm:hidden text-xs font-bold mt-1 text-neutral-800">
                      {formatPrice(item.product.price)}
                    </span>
                  </div>
                </div>

                {/* Subtotals & Actions */}
                <div className="flex items-center justify-between sm:justify-end gap-8 w-full sm:w-auto border-t sm:border-t-0 pt-4 sm:pt-0 border-neutral-100">
                  
                  {/* Stepper */}
                  <div className="flex items-center border border-border-dtc bg-warm-sand">
                    <button
                      onClick={() => updateQuantity(item.product.id, item.quantity - 1, isAuthenticated)}
                      className="p-1.5 hover:text-accent-dtc transition-colors cursor-pointer"
                      disabled={item.quantity <= 1}
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-3 text-xs font-semibold min-w-[24px] text-center">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => updateQuantity(item.product.id, item.quantity + 1, isAuthenticated)}
                      className="p-1.5 hover:text-accent-dtc transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Computed Price */}
                  <div className="text-right hidden sm:block min-w-[90px]">
                    <span className="block text-xs font-bold text-neutral-800">
                      {formatPrice(item.subtotal)}
                    </span>
                    <span className="text-[10px] text-muted-dtc">
                      {item.quantity} × {formatPrice(item.product.price)}
                    </span>
                  </div>

                  {/* Delete trigger */}
                  <button
                    onClick={() => removeFromCart(item.product.id, isAuthenticated)}
                    className="p-2 text-red-500 hover:text-red-700 transition-colors cursor-pointer"
                    title="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Checkout Order Summary */}
          <div className="bg-white border border-border-dtc p-6 space-y-6">
            <h3 className="text-xs uppercase tracking-wider font-bold border-b border-neutral-100 pb-3">
              Order Summary
            </h3>

            <div className="space-y-4 text-xs font-medium">
              <div className="flex justify-between text-muted-dtc">
                <span>Subtotal</span>
                <span>{formatPrice(getTotal())}</span>
              </div>
              <div className="flex justify-between text-muted-dtc">
                <span>Delivery</span>
                <span className="text-green-600 uppercase font-bold text-[10px] tracking-wider">Free</span>
              </div>
              <div className="border-t border-neutral-100 pt-4 flex justify-between items-center text-sm font-bold text-neutral-900">
                <span>Total Amount</span>
                <span className="text-base">{formatPrice(getTotal())}</span>
              </div>
            </div>

            <div className="pt-2">
              <Link href="/checkout" className="w-full">
                <Button variant="primary" size="lg" className="w-full flex items-center justify-center gap-2">
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>

            <Link href="/products" className="block text-center text-[10px] uppercase font-bold tracking-widest text-accent-dtc hover:underline">
              Continue Shopping
            </Link>
          </div>

        </div>
      )}

    </div>
  );
}
