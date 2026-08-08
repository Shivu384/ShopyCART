import React, { Suspense } from "react";
import { api, ProductResponse } from "@/lib/api";
import { ProductCard } from "@/components/product/ProductCard";
import { Search } from "lucide-react";
import Link from "next/link";
import { FilterSidebar } from "./FilterSidebar";

// Mock database to fallback if backend has zero records
const MOCK_CATALOG: ProductResponse[] = [
  { id: 1, product_name: "Noise Cancelling Headphones", category: "Electronics", subcategory: "Audio", price: 24900, desc: "", image: "" },
  { id: 2, product_name: "Canvas Backpack", category: "Fashion", subcategory: "Bags", price: 4500, desc: "", image: "" },
  { id: 3, product_name: "Mechanical Keyboard", category: "Electronics", subcategory: "Keyboards", price: 8900, desc: "", image: "" },
  { id: 4, product_name: "Organic Cotton Hoodie", category: "Fashion", subcategory: "Clothing", price: 3200, desc: "", image: "" },
  { id: 5, product_name: "Studio Reference Monitor Speakers", category: "Electronics", subcategory: "Audio", price: 34900, desc: "", image: "" },
  { id: 6, product_name: "Waterproof Travel Duffle Bag", category: "Fashion", subcategory: "Bags", price: 6200, desc: "", image: "" },
];

interface ProductsPageProps {
  searchParams: Promise<{
    category?: string;
    subcategory?: string;
    search?: string;
    min_price?: string;
    max_price?: string;
    ordering?: string;
    search_type?: string;
  }>;
}

async function fetchFilteredProducts(params: any): Promise<ProductResponse[]> {
  try {
    // If semantic search is toggled and a search query is typed, call semantic search API
    if (params.search_type === "semantic" && params.search) {
      return await api.products.semanticSearch(params.search);
    }

    // Transform searchParams query keys into Django filters
    const query: any = {};
    if (params.category) query.category = params.category;
    if (params.subcategory) query.subcategory = params.subcategory;
    if (params.search) query.search = params.search;
    
    // min_price and max_price map to ProductFilter min_price/max_price fields in backend
    if (params.min_price) query.min_price = params.min_price;
    if (params.max_price) query.max_price = params.max_price;
    if (params.ordering) query.ordering = params.ordering;

    const res = await api.products.list(query);
    if (res && res.results) {
      return res.results;
    }
  } catch (err) {
    console.warn("Django products endpoint offline. Fallback to local filtering.", err);
  }


  // Fallback in-memory catalog filtering
  let filtered = [...MOCK_CATALOG];
  if (params.category) {
    filtered = filtered.filter(p => p.category.toLowerCase() === params.category.toLowerCase());
  }
  if (params.subcategory) {
    filtered = filtered.filter(p => p.subcategory.toLowerCase() === params.subcategory.toLowerCase());
  }
  if (params.search) {
    const q = params.search.toLowerCase();
    filtered = filtered.filter(p => p.product_name.toLowerCase().includes(q) || p.desc.toLowerCase().includes(q));
    if (params.search_type === "semantic") {
      filtered = filtered.map(p => {
        const score = p.product_name.toLowerCase().includes(q) ? 0.9412 : 0.7853;
        return { ...p, similarity_score: score };
      });
      filtered.sort((a, b) => (b.similarity_score || 0) - (a.similarity_score || 0));
    }
  }
  if (params.min_price) {
    filtered = filtered.filter(p => p.price >= parseFloat(params.min_price));
  }
  if (params.max_price) {
    filtered = filtered.filter(p => p.price <= parseFloat(params.max_price));
  }
  if (params.ordering) {
    if (params.ordering === "price") {
      filtered.sort((a, b) => a.price - b.price);
    } else if (params.ordering === "-price") {
      filtered.sort((a, b) => b.price - a.price);
    }
  }
  return filtered;
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const params = await searchParams;
  const products = await fetchFilteredProducts(params);

  // Fetch unique categories for sidebar filters
  let categories: Record<string, string[]> = {
    Electronics: ["Audio", "Keyboards"],
    Fashion: ["Bags", "Clothing"],
  };
  try {
    const apiCats = await api.products.categories();
    if (Object.keys(apiCats).length > 0) {
      categories = apiCats;
    }
  } catch {
    // fallback
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 font-sans-dtc">
      <div className="flex flex-col md:flex-row gap-8">
        
        {/* Sidebar Filters */}
        <aside className="w-full md:w-64 flex-shrink-0">
          <Suspense fallback={<div className="h-40 animate-pulse bg-neutral-100 border border-border-dtc" />}>
            <FilterSidebar categories={categories} />
          </Suspense>
        </aside>

        {/* Catalog Grid */}
        <div className="flex-1 space-y-6">
          <div className="flex items-center justify-between border-b border-border-dtc pb-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-dtc">
              Showing {products.length} {products.length === 1 ? "Product" : "Products"}
            </span>
            
            {/* Sorting links */}
            <div className="flex items-center gap-4 text-xs font-semibold uppercase tracking-wider text-neutral-800">
              <span className="text-muted-dtc font-normal">Sort:</span>
              <Link
                href={{ query: { ...params, ordering: "price" } }}
                className={params.ordering === "price" ? "text-accent-dtc underline" : "hover:text-accent-dtc"}
              >
                Price ↑
              </Link>
              <Link
                href={{ query: { ...params, ordering: "-price" } }}
                className={params.ordering === "-price" ? "text-accent-dtc underline" : "hover:text-accent-dtc"}
              >
                Price ↓
              </Link>
              <Link
                href={{ query: { ...params, ordering: "" } }}
                className={!params.ordering ? "text-accent-dtc underline" : "hover:text-accent-dtc"}
              >
                Featured
              </Link>
            </div>
          </div>

          {products.length === 0 ? (
            <div className="text-center py-20 bg-white border border-border-dtc">
              <Search className="w-10 h-10 text-neutral-300 mx-auto mb-4" />
              <p className="text-sm font-medium uppercase tracking-wider text-muted-dtc">
                No products match your filters
              </p>
              <Link href="/products" className="text-xs uppercase tracking-wider underline font-bold mt-4 inline-block text-accent-dtc">
                Clear Filters
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
