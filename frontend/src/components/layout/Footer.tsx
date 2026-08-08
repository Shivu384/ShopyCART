"use client";

import React from "react";
import Link from "next/link";
import { ShieldCheck, CreditCard, Lock } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-white dark:bg-[#16221C] border-t border-border-dtc dark:border-neutral-800 font-sans-dtc mt-auto text-foreground transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          
          {/* Brand Column */}
          <div className="space-y-4">
            <span className="font-serif-dtc font-extrabold text-lg uppercase tracking-widest text-accent-dtc dark:text-emerald-400">
              ShopyCart
            </span>
            <p className="text-xs text-muted-dtc dark:text-neutral-400 leading-relaxed pr-4">
              Curated essentials for modern living. Designed with restraint, crafted with quality, and delivered with care.
            </p>

            {/* Trust Badges */}
            <div className="flex items-center gap-3 pt-2">
              <div className="flex items-center gap-1 text-[10px] uppercase font-bold tracking-wider text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 px-2 py-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>256-Bit SSL</span>
              </div>
              <div className="flex items-center gap-1 text-[10px] uppercase font-bold tracking-wider text-neutral-700 dark:text-neutral-300 bg-neutral-100 dark:bg-neutral-800 px-2 py-1">
                <Lock className="w-3.5 h-3.5" />
                <span>Encrypted Checkout</span>
              </div>
            </div>
          </div>

          {/* Shop Column */}
          <div>
            <h4 className="text-xs uppercase tracking-widest font-bold mb-4">Explore</h4>
            <ul className="space-y-2.5 text-[11px] uppercase tracking-wider text-muted-dtc dark:text-neutral-400 font-medium">
              <li>
                <Link href="/products" className="hover:text-accent-dtc dark:hover:text-emerald-400 transition-colors">
                  All Catalog
                </Link>
              </li>
              <li>
                <Link href="/products?category=Electronics" className="hover:text-accent-dtc dark:hover:text-emerald-400 transition-colors">
                  Electronics
                </Link>
              </li>
              <li>
                <Link href="/products?category=Fashion" className="hover:text-accent-dtc dark:hover:text-emerald-400 transition-colors">
                  Fashion Apparel
                </Link>
              </li>
            </ul>
          </div>

          {/* Support Column */}
          <div>
            <h4 className="text-xs uppercase tracking-widest font-bold mb-4">Concierge</h4>
            <ul className="space-y-2.5 text-[11px] uppercase tracking-wider text-muted-dtc dark:text-neutral-400 font-medium">
              <li>
                <span className="hover:text-accent-dtc dark:hover:text-emerald-400 transition-colors cursor-pointer">
                  Shipping & Dispatch
                </span>
              </li>
              <li>
                <span className="hover:text-accent-dtc dark:hover:text-emerald-400 transition-colors cursor-pointer">
                  Returns & Guarantee
                </span>
              </li>
              <li>
                <span className="hover:text-accent-dtc dark:hover:text-emerald-400 transition-colors cursor-pointer">
                  Privacy Policy
                </span>
              </li>
            </ul>
          </div>

          {/* Newsletter Column */}
          <div className="space-y-4">
            <h4 className="text-xs uppercase tracking-widest font-bold">Stay Connected</h4>
            <p className="text-xs text-muted-dtc dark:text-neutral-400 leading-relaxed">
              Subscribe to receive private collection drops and editorial updates.
            </p>
            <form onSubmit={(e) => e.preventDefault()} className="flex">
              <label htmlFor="newsletter-email-input" className="sr-only">Newsletter Email</label>
              <input
                id="newsletter-email-input"
                type="email"
                placeholder="Enter email address"
                className="bg-warm-sand dark:bg-[#0F1713] border border-border-dtc dark:border-neutral-700 text-xs px-3 py-2.5 focus:outline-none focus:border-accent-dtc dark:focus:border-emerald-400 w-full placeholder:text-neutral-400 text-foreground"
              />
              <button
                type="submit"
                className="bg-primary dark:bg-emerald-500 text-primary-foreground dark:text-neutral-950 text-[10px] uppercase font-bold tracking-widest px-4 hover:bg-neutral-800 dark:hover:bg-emerald-400 transition-colors cursor-pointer"
              >
                Join
              </button>
            </form>
          </div>
        </div>

        {/* Divider & Copyright */}
        <div className="border-t border-border-dtc dark:border-neutral-800 mt-12 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <span className="text-[10px] uppercase tracking-wider text-muted-dtc dark:text-neutral-400 font-medium">
            © {new Date().getFullYear()} ShopyCart DTC Store. All rights reserved.
          </span>
          <div className="flex items-center gap-3 text-[10px] uppercase tracking-wider text-muted-dtc dark:text-neutral-400">
            <CreditCard className="w-3.5 h-3.5" />
            <span>Paytm • Visa • Mastercard • UPI</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
