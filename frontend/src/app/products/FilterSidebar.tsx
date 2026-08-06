"use client";

import React, { useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";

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
  const [minPrice, setMinPrice] = useState(searchParams.get("min_price") || "");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("max_price") || "");
  const [localSearch, setLocalSearch] = useState(currentSearch);

  const updateFilter = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    
    // Reset page index if any filters are modified
    params.delete("page");

    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }

    // If changing category, clean up subcategory mismatch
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
    <div className="space-y-8 bg-white border border-border-dtc p-6 font-sans-dtc">
      
      {/* Title */}
      <div className="flex justify-between items-center border-b border-border-dtc pb-3">
        <h3 className="text-xs uppercase tracking-wider font-bold">Filter By</h3>
        {(currentCategory || currentSubcategory || currentSearch || minPrice || maxPrice) && (
          <button
            onClick={handleClearAll}
            className="text-[9px] uppercase tracking-widest text-red-500 font-bold hover:underline cursor-pointer"
          >
            Clear All
          </button>
        )}
      </div>

      {/* Text Search */}
      <form onSubmit={handleSearchSubmit} className="space-y-2">
        <label className="block text-[10px] uppercase tracking-wider text-muted-dtc font-bold">
          Search
        </label>
        <div className="relative flex items-center">
          <input
            type="text"
            placeholder="Type and enter..."
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            className="w-full bg-warm-sand border border-border-dtc text-xs px-3 py-2 pr-8 focus:outline-none focus:border-accent-dtc"
          />
          {localSearch && (
            <button
              type="button"
              onClick={() => { setLocalSearch(""); updateFilter("search", ""); }}
              className="absolute right-7 text-neutral-400 hover:text-red-500 cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          )}
          <button type="submit" className="absolute right-2 text-neutral-400 hover:text-accent-dtc cursor-pointer">
            <Search className="w-3.5 h-3.5" />
          </button>
        </div>
      </form>

      {/* Categories list */}
      <div className="space-y-3">
        <h4 className="text-[10px] uppercase tracking-wider text-muted-dtc font-bold">
          Categories
        </h4>
        <div className="flex flex-col gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-800">
          <button
            onClick={() => updateFilter("category", "")}
            className={`text-left hover:text-accent-dtc cursor-pointer ${
              !currentCategory ? "text-accent-dtc font-extrabold" : ""
            }`}
          >
            All Departments
          </button>
          {Object.keys(categories).map((cat) => (
            <button
              key={cat}
              onClick={() => updateFilter("category", cat)}
              className={`text-left hover:text-accent-dtc cursor-pointer ${
                currentCategory === cat ? "text-accent-dtc font-extrabold" : ""
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Subcategories (only drill down if category is selected) */}
      {currentCategory && categories[currentCategory] && (
        <div className="space-y-3">
          <h4 className="text-[10px] uppercase tracking-wider text-muted-dtc font-bold">
            Sub-department
          </h4>
          <div className="flex flex-col gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-800">
            <button
              onClick={() => updateFilter("subcategory", "")}
              className={`text-left hover:text-accent-dtc cursor-pointer ${
                !currentSubcategory ? "text-accent-dtc font-extrabold" : ""
              }`}
            >
              All {currentCategory}
            </button>
            {categories[currentCategory].map((sub) => (
              <button
                key={sub}
                onClick={() => updateFilter("subcategory", sub)}
                className={`text-left hover:text-accent-dtc cursor-pointer ${
                  currentSubcategory === sub ? "text-accent-dtc font-extrabold" : ""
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
        <h4 className="text-[10px] uppercase tracking-wider text-muted-dtc font-bold">
          Price Range
        </h4>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <span className="block text-[9px] uppercase tracking-wide text-muted-dtc mb-1">Min (₹)</span>
            <input
              type="number"
              placeholder="0"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              className="w-full bg-warm-sand border border-border-dtc text-xs p-2 focus:outline-none focus:border-accent-dtc font-sans-dtc"
            />
          </div>
          <div>
            <span className="block text-[9px] uppercase tracking-wide text-muted-dtc mb-1">Max (₹)</span>
            <input
              type="number"
              placeholder="50000"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="w-full bg-warm-sand border border-border-dtc text-xs p-2 focus:outline-none focus:border-accent-dtc font-sans-dtc"
            />
          </div>
        </div>
        <button
          type="submit"
          className="w-full bg-primary text-primary-foreground text-[10px] uppercase font-bold tracking-widest py-2 hover:bg-neutral-800 transition-colors cursor-pointer"
        >
          Apply Price
        </button>
      </form>

    </div>
  );
}
