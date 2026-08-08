"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShoppingBag, User, Search, LogOut, ChevronDown, Sun, Moon } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useCartStore } from "@/lib/store";
import { useTheme } from "../ThemeProvider";
import { CartDrawer } from "../cart/CartDrawer";
import { motion, AnimatePresence } from "framer-motion";

export function Header() {
  const { user, isAuthenticated, logout } = useAuth();
  const { getItemCount } = useCartStore();
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const router = useRouter();

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery("");
    }
  };

  const toggleTheme = () => {
    setTheme(resolvedTheme === "dark" ? "light" : "dark");
  };

  return (
    <header className="sticky top-0 z-40 bg-white/90 dark:bg-[#16221C]/90 backdrop-blur-md border-b border-border-dtc font-sans-dtc transition-colors">
      {/* Skip to content link for keyboard users */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-accent-dtc focus:text-white focus:rounded-none focus:outline-none focus:ring-2 focus:ring-accent-dtc"
      >
        Skip to main content
      </a>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        
        {/* Logo */}
        <Link href="/" className="flex-shrink-0 flex items-center gap-1.5 cursor-pointer focus:outline-none focus:ring-2 focus:ring-accent-dtc p-1">
          <span className="font-serif-dtc font-extrabold text-lg uppercase tracking-widest text-accent-dtc dark:text-emerald-400">
            ShopyCart
          </span>
        </Link>

        {/* Navigation links */}
        <nav className="hidden md:flex items-center gap-8 text-[11px] uppercase tracking-widest font-semibold text-neutral-800 dark:text-neutral-200" aria-label="Main Navigation">
          <Link href="/products" className="hover:text-accent-dtc dark:hover:text-emerald-400 transition-colors">
            Shop All
          </Link>
          <Link href="/products?category=Electronics" className="hover:text-accent-dtc dark:hover:text-emerald-400 transition-colors">
            Electronics
          </Link>
          <Link href="/products?category=Fashion" className="hover:text-accent-dtc dark:hover:text-emerald-400 transition-colors">
            Fashion
          </Link>
        </nav>

        {/* Search Bar */}
        <form onSubmit={handleSearchSubmit} className="hidden sm:flex items-center relative flex-1 max-w-xs" role="search">
          <label htmlFor="header-search-input" className="sr-only">Search catalog</label>
          <input
            id="header-search-input"
            type="text"
            placeholder="Search ShopyCart..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-warm-sand dark:bg-[#0F1713] border border-border-dtc dark:border-neutral-700 text-xs px-3 py-2 pr-8 focus:outline-none focus:border-accent-dtc dark:focus:border-emerald-400 text-foreground placeholder:text-neutral-400 font-sans-dtc"
          />
          <button
            type="submit"
            className="absolute right-2 text-neutral-400 hover:text-accent-dtc dark:hover:text-emerald-400 cursor-pointer"
            aria-label="Submit search"
          >
            <Search className="w-3.5 h-3.5" />
          </button>
        </form>

        {/* Action icons */}
        <div className="flex items-center gap-3 sm:gap-4">
          
          {/* Dark Mode Toggle */}
          <button
            onClick={toggleTheme}
            className="p-1.5 text-neutral-800 dark:text-neutral-200 hover:text-accent-dtc dark:hover:text-emerald-400 cursor-pointer rounded-full transition-colors"
            aria-label={`Switch to ${resolvedTheme === "dark" ? "light" : "dark"} mode`}
          >
            {resolvedTheme === "dark" ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-neutral-700" />
            )}
          </button>

          {/* User profile dropdown */}
          <div className="relative">
            {isAuthenticated ? (
              <div className="relative">
                <button
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-neutral-800 dark:text-neutral-200 hover:text-accent-dtc dark:hover:text-emerald-400 cursor-pointer"
                  aria-expanded={isUserMenuOpen}
                  aria-haspopup="true"
                  aria-label="User account menu"
                >
                  <User className="w-4 h-4" />
                  <span className="hidden lg:inline-block max-w-[80px] truncate">
                    {user?.first_name || user?.username.split("@")[0]}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 opacity-60" />
                </button>

                <AnimatePresence>
                  {isUserMenuOpen && (
                    <>
                      {/* Close overlay */}
                      <div className="fixed inset-0 z-10" onClick={() => setIsUserMenuOpen(false)} />
                      
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 8 }}
                        transition={{ duration: 0.15 }}
                        className="absolute right-0 mt-2 w-48 bg-white dark:bg-[#16221C] border border-border-dtc dark:border-neutral-700 shadow-lg rounded-none z-20 flex flex-col font-sans-dtc text-xs uppercase tracking-wider font-medium text-foreground"
                      >
                        <Link
                          href="/account"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="px-4 py-3 hover:bg-warm-sand dark:hover:bg-[#0F1713] border-b border-border-dtc dark:border-neutral-700 transition-colors"
                        >
                          My Dashboard
                        </Link>
                        <button
                          onClick={() => {
                            setIsUserMenuOpen(false);
                            logout();
                          }}
                          className="px-4 py-3 text-left text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors flex items-center gap-2 cursor-pointer w-full"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>Logout</span>
                        </button>
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <Link
                href="/auth/login"
                className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-neutral-800 dark:text-neutral-200 hover:text-accent-dtc dark:hover:text-emerald-400 cursor-pointer"
              >
                <User className="w-4 h-4" />
                <span className="hidden lg:inline-block">Sign In</span>
              </Link>
            )}
          </div>

          {/* Cart Icon trigger */}
          <button
            onClick={() => setIsCartOpen(true)}
            className="flex items-center relative p-1 text-neutral-800 dark:text-neutral-200 hover:text-accent-dtc dark:hover:text-emerald-400 cursor-pointer"
            aria-label={`Open shopping cart containing ${getItemCount()} items`}
          >
            <ShoppingBag className="w-5 h-5 stroke-[1.8]" />
            {getItemCount() > 0 && (
              <span className="absolute -top-0.5 -right-0.5 bg-accent-dtc text-white dark:bg-emerald-500 font-semibold text-[8px] min-w-[14px] h-[14px] px-1 rounded-full flex items-center justify-center">
                {getItemCount()}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Cart drawer overlay panel */}
      <CartDrawer isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
    </header>
  );
}
