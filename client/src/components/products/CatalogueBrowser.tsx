"use client";

import React, { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal, X, Search } from "lucide-react";
import { formatINR } from "@repo/utils";
import { ProductCard, type ProductCardData } from "./ProductCard";

interface CatalogueBrowserProps {
  products: ProductCardData[];
  total: number;
  page: number;
  totalPages: number;
  categories: Array<{ id: string; name: string; slug: string }>;
  collections: Array<{ id: string; name: string; slug: string }>;
  facets: {
    colors?: string[];
    fabrics?: string[];
    crafts?: string[];
    minPricePaise: number;
    maxPricePaise: number;
  };
  lockedCategorySlug?: string;
  lockedCollectionSlug?: string;
}

const PRICE_RANGES = [
  { label: "Under ₹50,000", min: "", max: "5000000" },
  { label: "₹50,000 – ₹1,00,000", min: "5000000", max: "10000000" },
  { label: "Above ₹1,00,000", min: "10000000", max: "" },
] as const;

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
  const [isPending, startTransition] = useTransition();
  const urlSearch = searchParams.get("search") ?? searchParams.get("q") ?? "";
  const [localSearch, setLocalSearch] = useState(urlSearch);
  const isFirstRender = useRef(true);

  useEffect(() => {
    setLocalSearch(urlSearch);
  }, [urlSearch]);

  const applyParams = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (v && v.trim()) {
        next.set(k, v.trim());
      } else {
        next.delete(k);
      }
    }
    if (!("page" in updates)) {
      next.delete("page");
    }
    if (updates.search && !next.get("sort")) {
      next.set("sort", "relevance");
    }
    const qs = next.toString();
    startTransition(() => {
      router.push(qs ? `${pathname}?${qs}` : pathname);
    });
  };

  const updateParam = (key: string, value: string | null) => {
    applyParams({ [key]: value });
  };

  // Live debounced search as customer types in the catalogue search box
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const trimmed = localSearch.trim();
    if (trimmed === urlSearch.trim()) return;
    const timer = setTimeout(() => {
      const next = new URLSearchParams(searchParams.toString());
      next.delete("q");
      next.delete("page");
      if (trimmed) {
        next.set("search", trimmed);
        if (!next.get("sort")) next.set("sort", "relevance");
      } else {
        next.delete("search");
      }
      const qs = next.toString();
      startTransition(() => {
        router.push(qs ? `${pathname}?${qs}` : pathname);
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [localSearch, urlSearch, pathname, router, searchParams]);

  const clearAll = () => {
    setLocalSearch("");
    startTransition(() => {
      router.push(pathname);
    });
  };

  const activeCategory = lockedCategorySlug ?? searchParams.get("category") ?? "";
  const activeCollection = lockedCollectionSlug ?? searchParams.get("collection") ?? "";
  const activeColor = searchParams.get("color") ?? "";
  const activeFabric = searchParams.get("fabric") ?? "";
  const activeCraft = searchParams.get("craft") ?? "";
  const activeMinPrice = searchParams.get("minPricePaise") ?? "";
  const activeMaxPrice = searchParams.get("maxPricePaise") ?? "";
  const activeSort =
    searchParams.get("sort") ?? (urlSearch ? "relevance" : "featured");

  const activeChips: Array<{ label: string; onClear: () => void }> = [];
  if (urlSearch) {
    activeChips.push({
      label: `Search: "${urlSearch}"`,
      onClear: () => {
        setLocalSearch("");
        applyParams({ search: null, q: null });
      },
    });
  }
  if (!lockedCategorySlug && activeCategory) {
    const catName =
      categories.find((c) => c.slug === activeCategory)?.name ?? activeCategory;
    activeChips.push({
      label: `Category: ${catName}`,
      onClear: () => updateParam("category", null),
    });
  }
  if (!lockedCollectionSlug && activeCollection) {
    const colName =
      collections.find((c) => c.slug === activeCollection)?.name ?? activeCollection;
    activeChips.push({
      label: `Collection: ${colName}`,
      onClear: () => updateParam("collection", null),
    });
  }
  if (activeColor) {
    activeChips.push({
      label: `Palette: ${activeColor}`,
      onClear: () => updateParam("color", null),
    });
  }
  if (activeFabric) {
    activeChips.push({
      label: `Fabric: ${activeFabric}`,
      onClear: () => updateParam("fabric", null),
    });
  }
  if (activeCraft) {
    activeChips.push({
      label: `Craft: ${activeCraft}`,
      onClear: () => updateParam("craft", null),
    });
  }
  if (activeMinPrice || activeMaxPrice) {
    const minTxt = activeMinPrice ? formatINR(Number(activeMinPrice)) : "₹0";
    const maxTxt = activeMaxPrice ? formatINR(Number(activeMaxPrice)) : "Any";
    activeChips.push({
      label: `Price: ${minTxt} – ${maxTxt}`,
      onClear: () => applyParams({ minPricePaise: null, maxPricePaise: null }),
    });
  }

  const FilterControls = (
    <div className="space-y-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          applyParams({ search: localSearch.trim() || null, q: null });
        }}
        className="space-y-2"
      >
        <label className="text-xs uppercase tracking-[0.16em] text-[#78716C] font-semibold block">
          Elastic Search
        </label>
        <div className="flex border border-[#E7E1D8] bg-white focus-within:border-[#A67C52]">
          <input
            type="search"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Name, craft, fabric, SKU..."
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
        <p className="text-[11px] text-[#78716C]">
          Typo-tolerant search across styles, weaves & shades
        </p>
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

      <div className="space-y-2">
        <p className="text-xs uppercase tracking-[0.16em] text-[#78716C] font-semibold">
          Price Range
        </p>
        <div className="space-y-1.5">
          {PRICE_RANGES.map((range) => {
            const isSelected =
              activeMinPrice === range.min && activeMaxPrice === range.max;
            return (
              <button
                key={range.label}
                type="button"
                onClick={() =>
                  applyParams(
                    isSelected
                      ? { minPricePaise: null, maxPricePaise: null }
                      : {
                          minPricePaise: range.min || null,
                          maxPricePaise: range.max || null,
                        }
                  )
                }
                className={`block text-left text-xs w-full px-2.5 py-1.5 border transition-colors ${
                  isSelected
                    ? "bg-[#2C1810] text-white border-[#2C1810]"
                    : "bg-white text-[#57534E] border-[#E7E1D8] hover:border-[#A67C52]"
                }`}
              >
                {range.label}
              </button>
            );
          })}
        </div>
      </div>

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

      {(facets.colors?.length ?? 0) > 0 ? (
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-[0.16em] text-[#78716C] font-semibold">
            Palette
          </p>
          <div className="flex flex-wrap gap-2">
            {(facets.colors ?? []).map((c) => (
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

      {(facets.fabrics?.length ?? 0) > 0 ? (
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
            {(facets.fabrics ?? []).map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      {(facets.crafts?.length ?? 0) > 0 ? (
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-[0.16em] text-[#78716C] font-semibold">
            Artisan Craft
          </p>
          <div className="flex flex-wrap gap-2">
            {(facets.crafts ?? []).map((cr) => (
              <button
                key={cr}
                type="button"
                onClick={() => updateParam("craft", activeCraft === cr ? null : cr)}
                className={`px-2.5 py-1 text-xs border transition-colors ${
                  activeCraft === cr
                    ? "bg-[#2C1810] text-white border-[#2C1810]"
                    : "bg-white text-[#57534E] border-[#E7E1D8] hover:border-[#A67C52]"
                }`}
              >
                {cr}
              </button>
            ))}
          </div>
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
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-12">
      {/* Quick Category Pills */}
      {!lockedCategorySlug && categories.length > 0 ? (
        <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-6 border-b border-[#E7E1D8]">
          <button
            type="button"
            onClick={() => updateParam("category", null)}
            className={`px-4 py-1.5 text-xs uppercase tracking-[0.12em] whitespace-nowrap border transition-colors ${
              !activeCategory
                ? "bg-[#2C1810] text-white border-[#2C1810]"
                : "bg-white text-[#57534E] border-[#E7E1D8] hover:border-[#A67C52]"
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() =>
                updateParam("category", activeCategory === cat.slug ? null : cat.slug)
              }
              className={`px-4 py-1.5 text-xs uppercase tracking-[0.12em] whitespace-nowrap border transition-colors ${
                activeCategory === cat.slug
                  ? "bg-[#2C1810] text-white border-[#2C1810]"
                  : "bg-white text-[#57534E] border-[#E7E1D8] hover:border-[#A67C52]"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-6 border-b border-[#E7E1D8]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 px-3.5 py-2 text-xs uppercase tracking-wider border border-[#E7E1D8] bg-white"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Filters
          </button>
          <p className="text-sm text-[#57534E] inline-flex items-center gap-2">
            <span>
              Showing <span className="font-semibold text-[#1C1917]">{products.length}</span> of{" "}
              <span className="font-semibold text-[#1C1917]">{total}</span> pieces
            </span>
            {isPending ? (
              <span
                role="status"
                aria-label="Updating catalogue"
                className="inline-block w-16 h-2 bg-[#DED6CA] animate-skeleton-pulse"
              />
            ) : null}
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
            <option value="relevance">Relevance</option>
            <option value="newest">Newest Arrivals</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="name_asc">Name: A to Z</option>
          </select>
        </div>
      </div>

      {activeChips.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 mb-6">
          {activeChips.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={chip.onClear}
              className="inline-flex items-center gap-1.5 px-3 py-1 text-xs bg-[#F3EFE9] border border-[#E7E1D8] text-[#1C1917] hover:border-[#2C1810]"
            >
              <span>{chip.label}</span>
              <X className="w-3 h-3" />
            </button>
          ))}
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <aside className="hidden lg:block lg:col-span-3">{FilterControls}</aside>

        <div
          className={`lg:col-span-9 transition-opacity duration-150 ease-out ${
            isPending ? "opacity-65 pointer-events-none" : "opacity-100"
          }`}
          aria-busy={isPending}
        >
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
                className="px-5 py-2.5 text-xs uppercase tracking-wider text-white bg-[#2C1810] press-feedback"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {products.map((product, idx) => (
                <ProductCard key={product.id} product={product} staggerIndex={idx} />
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
          className="fixed inset-0 z-50 lg:hidden bg-black/40 animate-media-reveal"
          role="dialog"
          aria-modal="true"
          aria-label="Catalogue Filters"
        >
          <div className="bg-[#FAF8F5] w-80 max-w-[85vw] h-full p-6 overflow-y-auto animate-route-enter">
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
