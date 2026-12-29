"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Menu, MessageCircle, Search, X, ChevronDown, ArrowRight, Sparkles } from "lucide-react";
import { buildCloudinaryUrl, formatINR, safeCreateWhatsAppLink } from "@repo/utils";
import { trackAnalyticsClient } from "@/lib/analytics-client";

interface NavItem {
  id: string;
  name: string;
  slug: string;
}

interface SearchAutocompleteResponse {
  query: string;
  categories: Array<{ id: string; name: string; slug: string; productCount: number }>;
  collections: Array<{ id: string; name: string; slug: string }>;
  attributes: Array<{ label: string; facet: "color" | "fabric" | "craft" }>;
  products: Array<{
    id: string;
    slug: string;
    name: string;
    categoryName: string;
    basePricePaise: number;
    imageUrl: string;
  }>;
}

interface SiteHeaderProps {
  brandName: string;
  logoUrl?: string | null;
  announcementEnabled: boolean;
  announcementText: string;
  whatsappNumber: string;
  categories: NavItem[];
  collections: NavItem[];
}

export function SiteHeader({
  brandName,
  logoUrl,
  announcementEnabled,
  announcementText,
  whatsappNumber,
  categories,
  collections,
}: SiteHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<"categories" | "collections" | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState<SearchAutocompleteResponse | null>(null);
  const [searching, setSearching] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (!openMenu) return;
    const onPointerDown = (e: PointerEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [openMenu]);

  const supportHref = safeCreateWhatsAppLink(
    whatsappNumber,
    `Hello ${brandName}! I would like styling assistance with your catalogue.`
  );

  useEffect(() => {
    if (!searchOpen) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(searchTerm.trim())}`,
          { signal: controller.signal }
        );
        if (res.ok) {
          const data = (await res.json()) as SearchAutocompleteResponse;
          setSearchResults(data);
        }
      } catch {
        // Ignore aborted fetches
      } finally {
        setSearching(false);
      }
    }, 150);

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [searchTerm, searchOpen]);

  useEffect(() => {
    if (!searchOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSearchOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [searchOpen]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    if (!q) return;
    trackAnalyticsClient({ eventType: "SEARCH", searchQuery: q });
    setSearchOpen(false);
    setMobileOpen(false);
    router.push(`/search?q=${encodeURIComponent(q)}`);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-[#E7E1D8] yb-entrance-nav">
      {announcementEnabled && announcementText ? (
        <div
          className="text-center text-[11px] sm:text-xs tracking-[0.14em] uppercase py-2 px-4 text-[#FAF8F5]"
          style={{ backgroundColor: "var(--brand-primary)" }}
        >
          {announcementText}
        </div>
      ) : null}

      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 h-16 sm:h-20 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            className="p-2 -ml-2 text-[#1C1917] hover:text-[var(--brand-accent)] transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>

        <Link
          href="/"
          className="flex items-center gap-3 shrink-0 group"
          aria-label={`${brandName} Home`}
        >
          {logoUrl ? (
            <img
              src={buildCloudinaryUrl(logoUrl, 400, "1:1")}
              alt={brandName}
              className="h-9 w-9 rounded-full object-cover ring-1 ring-[#A67C52]/60 bg-[#1C1917] shrink-0"
            />
          ) : null}
          <span className="font-editorial text-2xl sm:text-[1.7rem] font-semibold tracking-[0.04em] text-[#1C1917]">
            {brandName}
          </span>
        </Link>

        <nav
          ref={navRef}
          aria-label="Primary navigation"
          onMouseLeave={() => setOpenMenu(null)}
          className="hidden lg:flex items-center gap-7 text-sm tracking-[0.04em] text-[#1C1917]"
        >
          <Link
            href="/products"
            onMouseEnter={() => setOpenMenu(null)}
            onClick={() => setOpenMenu(null)}
            className="hover:text-[var(--brand-accent)] transition-colors font-medium"
          >
            Catalogue
          </Link>

          <div
            className="relative"
            onMouseEnter={() => setOpenMenu("categories")}
          >
            <button
              type="button"
              aria-expanded={openMenu === "categories"}
              onClick={() =>
                setOpenMenu((prev) => (prev === "categories" ? null : "categories"))
              }
              className={`inline-flex items-center gap-1 transition-colors font-medium py-2 ${
                openMenu === "categories"
                  ? "text-[var(--brand-accent)]"
                  : "hover:text-[var(--brand-accent)]"
              }`}
            >
              Categories <ChevronDown className="w-3.5 h-3.5" />
            </button>
            <div
              className={`transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] absolute left-0 top-full pt-2 w-64 z-50 ${
                openMenu === "categories"
                  ? "visible opacity-100 translate-y-0 pointer-events-auto"
                  : "invisible opacity-0 -translate-y-1 pointer-events-none"
              }`}
            >
              <div className="bg-white border border-[#E7E1D8] shadow-lg p-2">
                <Link
                  href="/categories"
                  onClick={() => setOpenMenu(null)}
                  className="block px-3 py-2 text-xs uppercase tracking-[0.14em] font-semibold text-[var(--brand-accent)] border-b border-[#F3EFE9] mb-1 hover:bg-[#F3EFE9]"
                >
                  Browse All Categories
                </Link>
                {categories.map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/categories/${cat.slug}`}
                    onClick={() => setOpenMenu(null)}
                    className="block px-3 py-2 text-sm text-[#1C1917] hover:bg-[#F3EFE9] transition-colors"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <div
            className="relative"
            onMouseEnter={() => setOpenMenu("collections")}
          >
            <button
              type="button"
              aria-expanded={openMenu === "collections"}
              onClick={() =>
                setOpenMenu((prev) => (prev === "collections" ? null : "collections"))
              }
              className={`inline-flex items-center gap-1 transition-colors font-medium py-2 ${
                openMenu === "collections"
                  ? "text-[var(--brand-accent)]"
                  : "hover:text-[var(--brand-accent)]"
              }`}
            >
              Collections <ChevronDown className="w-3.5 h-3.5" />
            </button>
            <div
              className={`transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] absolute left-0 top-full pt-2 w-64 z-50 ${
                openMenu === "collections"
                  ? "visible opacity-100 translate-y-0 pointer-events-auto"
                  : "invisible opacity-0 -translate-y-1 pointer-events-none"
              }`}
            >
              <div className="bg-white border border-[#E7E1D8] shadow-lg p-2">
                <Link
                  href="/collections"
                  onClick={() => setOpenMenu(null)}
                  className="block px-3 py-2 text-xs uppercase tracking-[0.14em] font-semibold text-[var(--brand-accent)] border-b border-[#F3EFE9] mb-1 hover:bg-[#F3EFE9]"
                >
                  All Collections
                </Link>
                {collections.map((col) => (
                  <Link
                    key={col.id}
                    href={`/collections/${col.slug}`}
                    onClick={() => setOpenMenu(null)}
                    className="block px-3 py-2 text-sm text-[#1C1917] hover:bg-[#F3EFE9] transition-colors"
                  >
                    {col.name}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <Link
            href="/about"
            onMouseEnter={() => setOpenMenu(null)}
            onClick={() => setOpenMenu(null)}
            className="hover:text-[var(--brand-accent)] transition-colors font-medium"
          >
            Atelier
          </Link>
          <Link
            href="/contact"
            onMouseEnter={() => setOpenMenu(null)}
            onClick={() => setOpenMenu(null)}
            className="hover:text-[var(--brand-accent)] transition-colors font-medium"
          >
            Contact
          </Link>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="Search products"
            className="inline-flex items-center gap-2 px-3 py-2 text-sm text-[#1C1917] hover:text-[var(--brand-accent)] transition-colors border border-transparent hover:border-[#E7E1D8]"
          >
            <Search className="w-4 h-4 sm:w-5 sm:h-5" />
            <span className="hidden md:inline text-xs uppercase tracking-[0.12em]">Search</span>
          </button>

          {supportHref ? (
            <a
              href={supportHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackAnalyticsClient({ eventType: "WHATSAPP_SUPPORT_CLICK" })
              }
              className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-medium text-white transition-colors"
              style={{ backgroundColor: "var(--brand-primary)" }}
            >
              <MessageCircle className="w-4 h-4" />
              <span className="hidden sm:inline">WhatsApp Concierge</span>
            </a>
          ) : null}
        </div>
      </div>

      {searchOpen ? (
        <div className="border-t border-[#E7E1D8] bg-white px-4 py-5 shadow-xl animate-panel-enter">
          <div className="max-w-4xl mx-auto space-y-5">
            <form
              onSubmit={handleSearchSubmit}
              className="flex items-center gap-3"
            >
              <Search className="w-4 h-4 text-[#78716C] shrink-0" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search bridal lehengas, Banarasi silk, crimson, zardozi (typo-tolerant)..."
                aria-label="Search products"
                autoFocus
                className="w-full py-2 text-sm sm:text-base bg-transparent border-b border-[#E7E1D8] focus:border-[var(--brand-accent)] focus:outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2 text-xs uppercase tracking-wider text-white font-medium shrink-0"
                style={{ backgroundColor: "var(--brand-primary)" }}
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="p-2 text-[#57534E] hover:text-[#1C1917]"
              >
                <X className="w-4 h-4" />
              </button>
            </form>

            {searchResults ? (
              <div className="space-y-4">
                {searchResults.categories.length > 0 ||
                searchResults.collections.length > 0 ||
                searchResults.attributes.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] uppercase tracking-[0.14em] text-[#78716C] mr-1 inline-flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-[var(--brand-accent)]" />
                      {searchTerm.trim() ? "Instant Matches" : "Explore"}
                    </span>
                    {searchResults.categories.map((c) => (
                      <Link
                        key={c.id}
                        href={`/categories/${c.slug}`}
                        onClick={() => setSearchOpen(false)}
                        className="px-3 py-1 text-xs bg-[#FAF8F5] border border-[#E7E1D8] hover:border-[var(--brand-accent)] text-[#1C1917]"
                      >
                        {c.name} ({c.productCount})
                      </Link>
                    ))}
                    {searchResults.collections.map((col) => (
                      <Link
                        key={col.id}
                        href={`/collections/${col.slug}`}
                        onClick={() => setSearchOpen(false)}
                        className="px-3 py-1 text-xs bg-[#F3EFE9] border border-[#E7E1D8] hover:border-[var(--brand-accent)] text-[#2C1810]"
                      >
                        {col.name}
                      </Link>
                    ))}
                    {searchResults.attributes.map((attr) => (
                      <Link
                        key={`${attr.facet}:${attr.label}`}
                        href={`/products?${attr.facet}=${encodeURIComponent(attr.label)}`}
                        onClick={() => setSearchOpen(false)}
                        className="px-2.5 py-1 text-xs bg-white border border-dashed border-[#E7E1D8] hover:border-[var(--brand-accent)] text-[#57534E]"
                      >
                        {attr.label}
                      </Link>
                    ))}
                  </div>
                ) : null}

                {searching && !searchResults ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3" aria-busy="true">
                    {Array.from({ length: 3 }).map((_, idx) => (
                      <div key={idx} className="flex items-center gap-3 p-2.5 border border-[#E7E1D8] bg-[#FAF8F5]">
                        <div className="w-14 h-16 bg-[#EDE7DD] animate-skeleton-pulse shrink-0" />
                        <div className="flex-1 space-y-2">
                          <div className="h-2.5 w-16 bg-[#EDE7DD] animate-skeleton-pulse" />
                          <div className="h-4 w-3/4 bg-[#EDE7DD] animate-skeleton-pulse" />
                          <div className="h-3 w-20 bg-[#F3EFE9] animate-skeleton-pulse" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : searchResults.products.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[55vh] overflow-y-auto pr-1">
                    {searchResults.products.map((item) => (
                      <Link
                        key={item.id}
                        href={`/products/${item.slug}`}
                        onClick={() => {
                          if (searchTerm.trim()) {
                            trackAnalyticsClient({
                              eventType: "SEARCH",
                              searchQuery: searchTerm.trim(),
                              productId: item.id,
                            });
                          }
                          setSearchOpen(false);
                        }}
                        className="flex items-center gap-3 p-2.5 border border-[#E7E1D8] hover:border-[var(--brand-accent)] bg-[#FAF8F5] transition-colors"
                      >
                        <img
                          src={buildCloudinaryUrl(item.imageUrl, 400)}
                          alt={item.name}
                          className="w-14 h-16 object-cover bg-[#F3EFE9] shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-[10px] uppercase tracking-[0.14em] text-[var(--brand-accent)]">
                            {item.categoryName}
                          </p>
                          <p className="text-sm font-medium text-[#1C1917] truncate">
                            {item.name}
                          </p>
                          <p className="text-xs font-semibold text-[#57534E] mt-0.5">
                            {formatINR(item.basePricePaise)}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#78716C]">
                    {searching ? "Searching catalogue..." : "No matching pieces found. Try a broader term or browse categories above."}
                  </p>
                )}

                {searchTerm.trim() ? (
                  <div className="pt-2 border-t border-[#F3EFE9] flex justify-between items-center text-xs">
                    <span className="text-[#78716C]">
                      {searching ? "Updating results..." : "Fuzzy & multi-attribute search active"}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        trackAnalyticsClient({
                          eventType: "SEARCH",
                          searchQuery: searchTerm.trim(),
                        });
                        setSearchOpen(false);
                        router.push(`/search?q=${encodeURIComponent(searchTerm.trim())}`);
                      }}
                      className="inline-flex items-center gap-1 font-semibold text-[#2C1810] hover:text-[var(--brand-accent)]"
                    >
                      View all results <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {mobileOpen ? (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/40 animate-media-reveal"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
        >
          <div className="bg-[#FAF8F5] w-80 max-w-[85vw] h-full p-6 flex flex-col justify-between overflow-y-auto shadow-2xl animate-route-enter">
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-[#E7E1D8] pb-4">
                <span className="font-editorial text-2xl font-semibold">
                  {brandName}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-2 -mr-2"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3">
                <Link
                  href="/products"
                  onClick={() => setMobileOpen(false)}
                  className="block py-1.5 text-base font-medium"
                >
                  All Products
                </Link>
                <div className="pt-2 border-t border-[#E7E1D8]">
                  <Link
                    href="/categories"
                    onClick={() => setMobileOpen(false)}
                    className="block text-[11px] uppercase tracking-[0.15em] text-[var(--brand-accent)] font-semibold mb-2"
                  >
                    All Categories
                  </Link>
                  {categories.map((cat) => (
                    <Link
                      key={cat.id}
                      href={`/categories/${cat.slug}`}
                      onClick={() => setMobileOpen(false)}
                      className="block py-1.5 text-sm text-[#57534E]"
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>
                <div className="pt-2 border-t border-[#E7E1D8]">
                  <Link
                    href="/collections"
                    onClick={() => setMobileOpen(false)}
                    className="block text-[11px] uppercase tracking-[0.15em] text-[var(--brand-accent)] font-semibold mb-2"
                  >
                    All Collections
                  </Link>
                  {collections.map((col) => (
                    <Link
                      key={col.id}
                      href={`/collections/${col.slug}`}
                      onClick={() => setMobileOpen(false)}
                      className="block py-1.5 text-sm text-[#57534E]"
                    >
                      {col.name}
                    </Link>
                  ))}
                </div>
                <div className="pt-2 border-t border-[#E7E1D8] space-y-2">
                  <Link
                    href="/about"
                    onClick={() => setMobileOpen(false)}
                    className="block py-1.5 text-sm font-medium"
                  >
                    About Atelier
                  </Link>
                  <Link
                    href="/contact"
                    onClick={() => setMobileOpen(false)}
                    className="block py-1.5 text-sm font-medium"
                  >
                    Contact & Studio
                  </Link>
                  <Link
                    href="/privacy"
                    onClick={() => setMobileOpen(false)}
                    className="block py-1.5 text-sm font-medium"
                  >
                    Privacy & WhatsApp Updates
                  </Link>
                </div>
              </div>
            </div>

            {supportHref ? (
              <a
                href={supportHref}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 w-full inline-flex items-center justify-center gap-2 py-3 px-4 text-sm font-medium text-white"
                style={{ backgroundColor: "var(--brand-primary)" }}
              >
                <MessageCircle className="w-4 h-4" />
                Chat on WhatsApp
              </a>
            ) : null}
          </div>
        </div>
      ) : null}
    </header>
  );
}
