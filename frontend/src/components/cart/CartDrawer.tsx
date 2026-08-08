"use client";

import React, { useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Plus, Minus, ShoppingBag, ArrowRight } from "lucide-react";
import Link from "next/link";
import { useCartStore } from "@/lib/store";
import { useAuth } from "@/lib/auth-context";
import { formatPrice, getMediaUrl } from "@/lib/utils";
import { Button } from "../ui/Button";
import { ImageWithFallback } from "../ui/ImageWithFallback";

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CartDrawer({ isOpen, onClose }: CartDrawerProps) {
  const { items, updateQuantity, removeFromCart, getTotal, getItemCount } = useCartStore();
  const { isAuthenticated } = useAuth();
  const drawerRef = useRef<HTMLDivElement>(null);

  // Close drawer on clicking outside or pressing Escape key
  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (drawerRef.current && !drawerRef.current.contains(event.target as Node)) {
        onClose();
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    if (isOpen) {
      document.body.style.overflow = "hidden";
      document.addEventListener("mousedown", handleOutsideClick);
      document.addEventListener("keydown", handleKeyDown);
    } else {
      document.body.style.overflow = "unset";
    }

    return () => {
      document.body.style.overflow = "unset";
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Overlay backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.5 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 z-50 pointer-events-auto backdrop-blur-xs"
            onClick={onClose}
          />

          {/* Drawer Panel */}
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", ease: "easeInOut", duration: 0.3 }}
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Shopping Cart Drawer"
            className="fixed right-0 top-0 bottom-0 w-full sm:max-w-md bg-warm-sand dark:bg-[#0F1713] shadow-2xl z-50 flex flex-col font-sans-dtc border-l border-border-dtc dark:border-neutral-800 text-foreground transition-colors"
          >
            {/* Header */}
            <div className="p-5 border-b border-border-dtc dark:border-neutral-800 flex justify-between items-center bg-white dark:bg-[#16221C]">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-accent-dtc dark:text-emerald-400" />
                <span className="font-semibold text-xs uppercase tracking-widest">
                  Your Cart ({getItemCount()})
                </span>
              </div>
              <button
                onClick={onClose}
                className="p-1 hover:text-accent-dtc dark:hover:text-emerald-400 transition-colors cursor-pointer rounded-sm"
                aria-label="Close cart drawer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Items List */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-16 px-4">
                  {/* Custom Empty Cart SVG Illustration */}
                  <div className="w-20 h-20 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-accent-dtc dark:text-emerald-400 flex items-center justify-center mb-4 border border-emerald-100 dark:border-emerald-900/50">
                    <ShoppingBag className="w-10 h-10 stroke-[1.2]" />
                  </div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-neutral-800 dark:text-neutral-200">
                    Your cart is feeling light
                  </h3>
                  <p className="text-xs text-muted-dtc dark:text-neutral-400 max-w-xs mt-1.5 leading-relaxed">
                    Discover our curated DTC essentials and start building your collection.
                  </p>
                  <Button variant="primary" size="sm" className="mt-6" onClick={onClose}>
                    Explore Catalog
                  </Button>
                </div>
              ) : (
                items.map((item) => (
                  <div
                    key={item.id}
                    className="flex gap-4 p-4 bg-white dark:bg-[#16221C] border border-border-dtc dark:border-neutral-800 relative transition-all"
                  >
                    {/* Image */}
                    <div className="relative w-16 h-20 bg-neutral-100 dark:bg-[#0F1713] flex-shrink-0">
                      <ImageWithFallback
                        src={getMediaUrl(item.product.image, item.product.product_name)}
                        alt={item.product.product_name}
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    </div>

                    {/* Details */}
                    <div className="flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between">
                          <h4 className="text-xs uppercase tracking-wide font-semibold pr-4 line-clamp-1">
                            {item.product.product_name}
                          </h4>
                          <span className="text-xs font-semibold">
                            {formatPrice(item.subtotal)}
                          </span>
                        </div>
                        <p className="text-[10px] text-muted-dtc dark:text-neutral-400 uppercase tracking-wider mt-0.5">
                          {item.product.category}
                        </p>
                      </div>

                      {/* Quantity Stepper & Remove */}
                      <div className="flex justify-between items-center mt-2">
                        <div className="flex items-center border border-border-dtc dark:border-neutral-700 bg-warm-sand dark:bg-[#0F1713]">
                          <button
                            onClick={() =>
                              updateQuantity(item.product.id, item.quantity - 1, isAuthenticated)
                            }
                            className="p-1 hover:text-accent-dtc dark:hover:text-emerald-400 transition-colors cursor-pointer"
                            aria-label={`Decrease quantity of ${item.product.product_name}`}
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2 text-xs font-medium min-w-[20px] text-center">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() =>
                              updateQuantity(item.product.id, item.quantity + 1, isAuthenticated)
                            }
                            className="p-1 hover:text-accent-dtc dark:hover:text-emerald-400 transition-colors cursor-pointer"
                            aria-label={`Increase quantity of ${item.product.product_name}`}
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <button
                          onClick={() => removeFromCart(item.product.id, isAuthenticated)}
                          className="text-[10px] uppercase tracking-wider text-red-500 hover:text-red-700 dark:hover:text-red-400 transition-colors font-semibold cursor-pointer"
                          aria-label={`Remove ${item.product.product_name} from cart`}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer summary */}
            {items.length > 0 && (
              <div className="p-5 border-t border-border-dtc dark:border-neutral-800 bg-white dark:bg-[#16221C] space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-dtc dark:text-neutral-400">
                    Subtotal
                  </span>
                  <span className="text-lg font-bold">{formatPrice(getTotal())}</span>
                </div>
                <p className="text-[10px] text-muted-dtc dark:text-neutral-400 tracking-wide">
                  Shipping, taxes, and discounts calculated at checkout.
                </p>
                <div className="grid gap-2 grid-cols-1">
                  <Link href="/cart" onClick={onClose} className="w-full">
                    <Button variant="outline" size="md" className="w-full">
                      View Cart
                    </Button>
                  </Link>
                  <Link href="/checkout" onClick={onClose} className="w-full">
                    <Button variant="primary" size="md" className="w-full flex items-center justify-center gap-2">
                      <span>Proceed to Checkout</span>
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  </Link>
                </div>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
