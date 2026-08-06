import React from "react";
import Link from "next/link";

export function Footer() {
  return (
    <footer className="bg-white border-t border-border-dtc font-sans-dtc mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          
          {/* Brand Column */}
          <div className="space-y-4">
            <span className="font-serif-dtc font-extrabold text-lg uppercase tracking-widest text-accent-dtc">
              ShopyCart
            </span>
            <p className="text-xs text-muted-dtc leading-relaxed pr-4">
              Premium curated essentials for modern living. Designed with restraint, built with quality, and delivered with care.
            </p>
          </div>

          {/* Shop Column */}
          <div>
            <h4 className="text-xs uppercase tracking-widest font-bold mb-4">Shop</h4>
            <ul className="space-y-2.5 text-[11px] uppercase tracking-wider text-muted-dtc font-medium">
              <li>
                <Link href="/products" className="hover:text-accent-dtc transition-colors">
                  All Products
                </Link>
              </li>
              <li>
                <Link href="/products?category=Electronics" className="hover:text-accent-dtc transition-colors">
                  Electronics
                </Link>
              </li>
              <li>
                <Link href="/products?category=Fashion" className="hover:text-accent-dtc transition-colors">
                  Fashion
                </Link>
              </li>
            </ul>
          </div>

          {/* Support Column */}
          <div>
            <h4 className="text-xs uppercase tracking-widest font-bold mb-4">Support</h4>
            <ul className="space-y-2.5 text-[11px] uppercase tracking-wider text-muted-dtc font-medium">
              <li>
                <span className="hover:text-accent-dtc transition-colors cursor-pointer">
                  Shipping & Returns
                </span>
              </li>
              <li>
                <span className="hover:text-accent-dtc transition-colors cursor-pointer">
                  Privacy Policy
                </span>
              </li>
              <li>
                <span className="hover:text-accent-dtc transition-colors cursor-pointer">
                  Terms of Service
                </span>
              </li>
            </ul>
          </div>

          {/* Newsletter Column */}
          <div className="space-y-4">
            <h4 className="text-xs uppercase tracking-widest font-bold">Stay Updated</h4>
            <p className="text-xs text-muted-dtc leading-relaxed">
              Subscribe to receive updates on collections, drops, and stories.
            </p>
            <div className="flex">
              <input
                type="email"
                placeholder="Enter email address"
                className="bg-warm-sand border border-border-dtc text-xs px-3 py-2.5 focus:outline-none focus:border-accent-dtc w-full placeholder:text-neutral-400"
              />
              <button className="bg-primary text-primary-foreground text-[10px] uppercase font-bold tracking-widest px-4 hover:bg-neutral-800 transition-colors cursor-pointer">
                Join
              </button>
            </div>
          </div>
        </div>

        {/* Divider & Copyright */}
        <div className="border-t border-border-dtc mt-12 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <span className="text-[10px] uppercase tracking-wider text-muted-dtc font-medium">
            © {new Date().getFullYear()} ShopyCart Store. All rights reserved.
          </span>
          <span className="text-[10px] uppercase tracking-wider text-muted-dtc font-medium">
            Solo ecommerce monorepo showcase project
          </span>
        </div>
      </div>
    </footer>
  );
}
