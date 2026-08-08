"use client";

import React, { useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Search, X, Sparkles } from "lucide-react";

interface FilterSidebarProps {
  categories: Record<string, string[]>;
}

export function FilterSidebar({ categories }: FilterSidebarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const currentCategory = searchParams.get("category") || "";
  const currentSubcategory = searchParams.get("subcategory") || "";
  const currentSearch = searchParams.get("search") || "";
  const currentSearchType = searchParams.get("search_type") || "keyword";
  const [minPrice, setMinPrice] = useState(searchParams.get("min_price") || "");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("max_price") || "");
  const [localSearch, setLocalSearch] = useState(currentSearch);

  const updateFilter = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("page");

    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }

    if (key === "category") {
      params.delete("subcategory");
    }

    router.push(`${pathname}?${params.toString()}`);
  };

  const handlePriceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams(searchParams.toString());
    
    if (minPrice) params.set("min_price", minPrice);
    else params.delete("min_price");

    if (maxPrice) params.set("max_price", maxPrice);
    else params.delete("max_price");

    router.push(`${pathname}?${params.toString()}`);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateFilter("search", localSearch);
  };

  const handleClearAll = () => {
    setMinPrice("");
    setMaxPrice("");
    setLocalSearch("");
    router.push(pathname);
  };

  return (
    <div
      role="region"
      aria-label="Product Catalog Filters"
      className="space-y-8 bg-white dark:bg-[#16221C] border border-border-dtc dark:border-neutral-800 p-6 font-sans-dtc text-foreground transition-colors"
    >
      {/* Title */}
      <div className="flex justify-between items-center border-b border-border-dtc dark:border-neutral-800 pb-3">
        <h3 className="text-xs uppercase tracking-wider font-bold">Filter Catalog</h3>
        {(currentCategory || currentSubcategory || currentSearch || minPrice || maxPrice) && (
          <button
            onClick={handleClearAll}
            className="text-[9px] uppercase tracking-widest text-red-500 font-bold hover:underline cursor-pointer"
            aria-label="Reset all active catalog filters"
          >
            Clear Filters
          </button>
        )}
      </div>

      {/* Text Search */}
      <form onSubmit={handleSearchSubmit} className="space-y-4">
        <div className="space-y-2">
          <label htmlFor="catalog-search-input" className="block text-[10px] uppercase tracking-wider text-muted-dtc dark:text-neutral-400 font-bold">
            Search Keyword
          </label>
          <div className="relative flex items-center">
            <input
              id="catalog-search-input"
              type="text"
              placeholder="Search products..."
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              className="w-full bg-warm-sand dark:bg-[#0F1713] border border-border-dtc dark:border-neutral-700 text-xs px-3 py-2 pr-8 focus:outline-none focus:border-accent-dtc dark:focus:border-emerald-400 text-foreground"
            />
            {localSearch && (
              <button
                type="button"
                onClick={() => { setLocalSearch(""); updateFilter("search", ""); updateFilter("search_type", ""); }}
                className="absolute right-7 text-neutral-400 hover:text-red-500 cursor-pointer"
                aria-label="Clear search input"
              >
                <X className="w-3 h-3" />
              </button>
            )}
            <button
              type="submit"
              className="absolute right-2 text-neutral-400 hover:text-accent-dtc dark:hover:text-emerald-400 cursor-pointer"
              aria-label="Execute search"
            >
              <Search className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Keyword vs Smart AI Semantic Search Toggle */}
        {currentSearch && (
          <div className="space-y-1.5 bg-warm-sand/60 dark:bg-[#0F1713]/60 p-3 border border-border-dtc dark:border-neutral-800 border-dashed">
            <span className="block text-[9px] uppercase tracking-wider text-muted-dtc dark:text-neutral-400 font-bold">
              Search Algorithm
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => updateFilter("search_type", "keyword")}
                className={`flex-1 text-[9px] uppercase font-bold tracking-widest py-1.5 border text-center transition-all cursor-pointer ${
                  currentSearchType === "keyword"
                    ? "bg-primary dark:bg-neutral-200 text-primary-foreground dark:text-neutral-900 border-primary"
                    : "bg-white dark:bg-[#16221C] text-muted-dtc border-border-dtc dark:border-neutral-700 hover:text-primary"
                }`}
              >
                Keyword
              </button>
              <button
                type="button"
                onClick={() => updateFilter("search_type", "semantic")}
                className={`flex-1 text-[9px] uppercase font-bold tracking-widest py-1.5 border text-center transition-all cursor-pointer flex items-center justify-center gap-1 ${
                  currentSearchType === "semantic"
                    ? "bg-gradient-to-r from-emerald-800 to-accent-dtc text-white border-emerald-700"
                    : "bg-white dark:bg-[#16221C] text-muted-dtc border-border-dtc dark:border-neutral-700 hover:text-primary"
                }`}
              >
                <Sparkles className="w-3 h-3 text-amber-300" />
                <span>AI Smart</span>
              </button>
            </div>
          </div>
        )}
      </form>

      {/* Categories list */}
      <div className="space-y-3">
        <h4 className="text-[10px] uppercase tracking-wider text-muted-dtc dark:text-neutral-400 font-bold">
          Categories
        </h4>
        <div className="flex flex-col gap-2 text-xs font-semibold uppercase tracking-wider">
          <button
            onClick={() => updateFilter("category", "")}
            className={`text-left hover:text-accent-dtc dark:hover:text-emerald-400 cursor-pointer ${
              !currentCategory ? "text-accent-dtc dark:text-emerald-400 font-extrabold" : "text-neutral-700 dark:text-neutral-300"
            }`}
          >
            All Departments
          </button>
          {Object.keys(categories).map((cat) => (
            <button
              key={cat}
              onClick={() => updateFilter("category", cat)}
              className={`text-left hover:text-accent-dtc dark:hover:text-emerald-400 cursor-pointer ${
                currentCategory === cat ? "text-accent-dtc dark:text-emerald-400 font-extrabold" : "text-neutral-700 dark:text-neutral-300"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Subcategories */}
      {currentCategory && categories[currentCategory] && (
        <div className="space-y-3">
          <h4 className="text-[10px] uppercase tracking-wider text-muted-dtc dark:text-neutral-400 font-bold">
            Sub-department
          </h4>
          <div className="flex flex-col gap-2 text-xs font-semibold uppercase tracking-wider">
            <button
              onClick={() => updateFilter("subcategory", "")}
              className={`text-left hover:text-accent-dtc dark:hover:text-emerald-400 cursor-pointer ${
                !currentSubcategory ? "text-accent-dtc dark:text-emerald-400 font-extrabold" : "text-neutral-700 dark:text-neutral-300"
              }`}
            >
              All {currentCategory}
            </button>
            {categories[currentCategory].map((sub) => (
              <button
                key={sub}
                onClick={() => updateFilter("subcategory", sub)}
                className={`text-left hover:text-accent-dtc dark:hover:text-emerald-400 cursor-pointer ${
                  currentSubcategory === sub ? "text-accent-dtc dark:text-emerald-400 font-extrabold" : "text-neutral-700 dark:text-neutral-300"
                }`}
              >
                {sub}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Price Range Filter */}
      <form onSubmit={handlePriceSubmit} className="space-y-3">
        <h4 className="text-[10px] uppercase tracking-wider text-muted-dtc dark:text-neutral-400 font-bold">
          Price Range
        </h4>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="min-price-input" className="block text-[9px] uppercase tracking-wide text-muted-dtc dark:text-neutral-400 mb-1">Min (₹)</label>
            <input
              id="min-price-input"
              type="number"
              placeholder="0"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              className="w-full bg-warm-sand dark:bg-[#0F1713] border border-border-dtc dark:border-neutral-700 text-xs p-2 focus:outline-none focus:border-accent-dtc dark:focus:border-emerald-400 text-foreground"
            />
          </div>
          <div>
            <label htmlFor="max-price-input" className="block text-[9px] uppercase tracking-wide text-muted-dtc dark:text-neutral-400 mb-1">Max (₹)</label>
            <input
              id="max-price-input"
              type="number"
              placeholder="50000"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="w-full bg-warm-sand dark:bg-[#0F1713] border border-border-dtc dark:border-neutral-700 text-xs p-2 focus:outline-none focus:border-accent-dtc dark:focus:border-emerald-400 text-foreground"
            />
          </div>
        </div>
        <button
          type="submit"
          className="w-full bg-primary dark:bg-emerald-500 text-primary-foreground dark:text-neutral-950 text-[10px] uppercase font-bold tracking-widest py-2 hover:bg-neutral-800 dark:hover:bg-emerald-400 transition-colors cursor-pointer"
        >
          Apply Filter
        </button>
      </form>
    </div>
  );
}
