"use client";

import React, { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal, X, Search } from "lucide-react";
import { ProductCard, type ProductCardData } from "./ProductCard";

interface CatalogueBrowserProps {
  products: ProductCardData[];
  total: number;
  page: number;
  totalPages: number;
  categories: Array<{ id: string; name: string; slug: string }>;
  collections: Array<{ id: string; name: string; slug: string }>;
  facets: {
    colors: string[];
    fabrics: string[];
    minPricePaise: number;
    maxPricePaise: number;
  };
  lockedCategorySlug?: string;
  lockedCollectionSlug?: string;
}

export function CatalogueBrowser({
  products,
  total,
  page,
  totalPages,
  categories,
  collections,
  facets,
  lockedCategorySlug,
  lockedCollectionSlug,
}: CatalogueBrowserProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [localSearch, setLocalSearch] = useState(searchParams.get("search") ?? searchParams.get("q") ?? "");

  const updateParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(searchParams.toString());
    if (value && value.trim()) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    if (key !== "page") {
      next.delete("page");
    }
    router.push(`${pathname}?${next.toString()}`);
  };

  const clearAll = () => {
    setLocalSearch("");
    router.push(pathname);
  };

  const activeCategory = lockedCategorySlug ?? searchParams.get("category") ?? "";
  const activeCollection = lockedCollectionSlug ?? searchParams.get("collection") ?? "";
  const activeColor = searchParams.get("color") ?? "";
  const activeFabric = searchParams.get("fabric") ?? "";
  const activeSort = searchParams.get("sort") ?? "featured";

  const FilterControls = (
    <div className="space-y-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          updateParam("search", localSearch);
        }}
        className="space-y-2"
      >
        <label className="text-xs uppercase tracking-[0.16em] text-[#78716C] font-semibold block">
          Search
        </label>
        <div className="flex border border-[#E7E1D8] bg-white">
          <input
            type="search"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Keyword or craft..."
            className="w-full px-3 py-2 text-sm focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Apply search filter"
            className="px-3 text-[#57534E] hover:text-[#1C1917]"
          >
            <Search className="w-4 h-4" />
          </button>
        </div>
      </form>

      {!lockedCategorySlug ? (
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-[0.16em] text-[#78716C] font-semibold">
            Category
          </p>
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => updateParam("category", null)}
              className={`block text-left text-sm w-full py-1 ${!activeCategory ? "font-semibold text-[#2C1810]" : "text-[#57534E]"}`}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => updateParam("category", cat.slug)}
                className={`block text-left text-sm w-full py-1 ${activeCategory === cat.slug ? "font-semibold text-[#2C1810]" : "text-[#57534E] hover:text-[#1C1917]"}`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {!lockedCollectionSlug && collections.length > 0 ? (
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-[0.16em] text-[#78716C] font-semibold">
            Collection
          </p>
          <select
            value={activeCollection}
            onChange={(e) => updateParam("collection", e.target.value || null)}
            aria-label="Filter by collection"
            className="w-full px-3 py-2 text-sm bg-white border border-[#E7E1D8]"
          >
            <option value="">All Collections</option>
            {collections.map((col) => (
              <option key={col.id} value={col.slug}>
                {col.name}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      {facets.colors.length > 0 ? (
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-[0.16em] text-[#78716C] font-semibold">
            Palette
          </p>
          <div className="flex flex-wrap gap-2">
            {facets.colors.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => updateParam("color", activeColor === c ? null : c)}
                className={`px-2.5 py-1 text-xs border transition-colors ${
                  activeColor === c
                    ? "bg-[#2C1810] text-white border-[#2C1810]"
                    : "bg-white text-[#57534E] border-[#E7E1D8] hover:border-[#A67C52]"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {facets.fabrics.length > 0 ? (
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-[0.16em] text-[#78716C] font-semibold">
            Fabric
          </p>
          <select
            value={activeFabric}
            onChange={(e) => updateParam("fabric", e.target.value || null)}
            aria-label="Filter by fabric"
            className="w-full px-3 py-2 text-sm bg-white border border-[#E7E1D8]"
          >
            <option value="">All Fabrics</option>
            {facets.fabrics.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      <button
        type="button"
        onClick={clearAll}
        className="text-xs underline underline-offset-4 text-[#78716C] hover:text-[#1C1917]"
      >
        Reset all filters
      </button>
    </div>
  );

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-14">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-8 border-b border-[#E7E1D8]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 px-3.5 py-2 text-xs uppercase tracking-wider border border-[#E7E1D8] bg-white"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Filters
          </button>
          <p className="text-sm text-[#57534E]">
            Showing <span className="font-semibold text-[#1C1917]">{products.length}</span> of{" "}
            <span className="font-semibold text-[#1C1917]">{total}</span> pieces
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label htmlFor="catalogue-sort" className="text-xs uppercase tracking-wider text-[#78716C]">
            Sort
          </label>
          <select
            id="catalogue-sort"
            value={activeSort}
            onChange={(e) => updateParam("sort", e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-[#E7E1D8]"
          >
            <option value="featured">Featured</option>
            <option value="newest">Newest Arrivals</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="name_asc">Name: A to Z</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <aside className="hidden lg:block lg:col-span-3">{FilterControls}</aside>

        <div className="lg:col-span-9">
          {products.length === 0 ? (
            <div className="bg-white border border-[#E7E1D8] p-12 text-center space-y-4">
              <p className="font-editorial text-2xl text-[#1C1917]">
                No matching pieces found
              </p>
              <p className="text-sm text-[#57534E]">
                Try clearing one or more filters, or contact our atelier on WhatsApp for custom sourcing.
              </p>
              <button
                type="button"
                onClick={clearAll}
                className="px-5 py-2.5 text-xs uppercase tracking-wider text-white bg-[#2C1810]"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          {totalPages > 1 ? (
            <div className="mt-10 flex items-center justify-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => updateParam("page", String(page - 1))}
                className="px-4 py-2 text-xs border border-[#E7E1D8] bg-white disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-xs text-[#57534E] px-3">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => updateParam("page", String(page + 1))}
                className="px-4 py-2 text-xs border border-[#E7E1D8] bg-white disabled:opacity-40"
              >
                Next
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {drawerOpen ? (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/40"
          role="dialog"
          aria-modal="true"
          aria-label="Catalogue Filters"
        >
          <div className="bg-[#FAF8F5] w-80 max-w-[85vw] h-full p-6 overflow-y-auto">
            <div className="flex items-center justify-between pb-4 mb-6 border-b border-[#E7E1D8]">
              <span className="font-editorial text-xl">Filter Pieces</span>
              <button type="button" onClick={() => setDrawerOpen(false)} aria-label="Close filters">
                <X className="w-5 h-5" />
              </button>
            </div>
            {FilterControls}
          </div>
        </div>
      ) : null}
    </div>
  );
}
