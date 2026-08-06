"use client";

import React, { useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Plus, Minus, ShoppingBag, ArrowRight } from "lucide-react";
import Link from "next/link";
import { useCartStore } from "@/lib/store";
import { useAuth } from "@/lib/auth-context";
import { formatPrice, getMediaUrl } from "@/lib/utils";
import Image from "next/image";
import { Button } from "../ui/Button";

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CartDrawer({ isOpen, onClose }: CartDrawerProps) {
  const { items, updateQuantity, removeFromCart, getTotal, getItemCount } = useCartStore();
  const { isAuthenticated } = useAuth();
  const drawerRef = useRef<HTMLDivElement>(null);

  // Close drawer on clicking outside
  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (drawerRef.current && !drawerRef.current.contains(event.target as Node)) {
        onClose();
      }
    }
    if (isOpen) {
      document.body.style.overflow = "hidden";
      document.addEventListener("mousedown", handleOutsideClick);
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Overlay backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.4 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black z-50 pointer-events-auto"
            onClick={onClose}
          />

          {/* Drawer Panel */}
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", ease: "easeInOut", duration: 0.35 }}
            ref={drawerRef}
            className="fixed right-0 top-0 bottom-0 w-full sm:max-w-md bg-warm-sand shadow-2xl z-50 flex flex-col font-sans-dtc border-l border-border-dtc"
          >
            {/* Header */}
            <div className="p-5 border-b border-border-dtc flex justify-between items-center bg-white">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-accent-dtc" />
                <span className="font-semibold text-sm uppercase tracking-wider">
                  Your Bag ({getItemCount()})
                </span>
              </div>
              <button
                onClick={onClose}
                className="p-1 hover:text-accent-dtc transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Items List */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-20">
                  <ShoppingBag className="w-12 h-12 text-neutral-300 mb-4 stroke-1" />
                  <p className="text-sm font-medium uppercase tracking-wider text-muted-dtc">
                    Your shopping bag is empty
                  </p>
                  <Button variant="outline" size="sm" className="mt-5" onClick={onClose}>
                    Start Shopping
                  </Button>
                </div>
              ) : (
                items.map((item) => (
                  <div
                    key={item.id}
                    className="flex gap-4 p-4 bg-white border border-border-dtc relative transition-all"
                  >
                    {/* Image */}
                    <div className="relative w-16 h-20 bg-neutral-100 flex-shrink-0">
                      <Image
                        src={getMediaUrl(item.product.image)}
                        alt={item.product.product_name}
                        fill
                        sizes="64px"
                        className="object-cover"
                        loading="lazy"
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
                        <p className="text-[10px] text-muted-dtc uppercase tracking-wider mt-0.5">
                          {item.product.category}
                        </p>
                      </div>

                      {/* Quantity Stepper & Remove */}
                      <div className="flex justify-between items-center mt-2">
                        <div className="flex items-center border border-border-dtc bg-warm-sand">
                          <button
                            onClick={() =>
                              updateQuantity(item.product.id, item.quantity - 1, isAuthenticated)
                            }
                            className="p-1 hover:text-accent-dtc transition-colors cursor-pointer"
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
                            className="p-1 hover:text-accent-dtc transition-colors cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <button
                          onClick={() => removeFromCart(item.product.id, isAuthenticated)}
                          className="text-[10px] uppercase tracking-wider text-red-500 hover:text-red-700 transition-colors font-medium cursor-pointer"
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
              <div className="p-5 border-t border-border-dtc bg-white space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-medium uppercase tracking-wider text-muted-dtc">
                    Subtotal
                  </span>
                  <span className="text-lg font-bold">{formatPrice(getTotal())}</span>
                </div>
                <p className="text-[10px] text-muted-dtc tracking-wide">
                  Shipping, taxes, and discounts calculated at checkout.
                </p>
                <div className="grid gap-2 grid-cols-1">
                  <Link href="/cart" onClick={onClose} className="w-full">
                    <Button variant="outline" size="md" className="w-full">
                      View Bag
                    </Button>
                  </Link>
                  <Link href="/checkout" onClick={onClose} className="w-full">
                    <Button variant="primary" size="md" className="w-full flex items-center justify-center gap-2">
                      <span>Checkout</span>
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
