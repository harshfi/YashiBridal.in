"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Menu, MessageCircle, Search, X, ChevronDown } from "lucide-react";
import { safeCreateWhatsAppLink } from "@repo/utils";
import { trackAnalyticsClient } from "@/lib/analytics-client";

interface NavItem {
  id: string;
  name: string;
  slug: string;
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
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const router = useRouter();

  const supportHref = safeCreateWhatsAppLink(
    whatsappNumber,
    `Hello ${brandName}! I would like styling assistance with your catalogue.`
  );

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
    <header className="sticky top-0 z-40 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-[#E7E1D8]">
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
              src={logoUrl}
              alt={brandName}
              className="h-9 w-auto object-contain"
            />
          ) : null}
          <span className="font-editorial text-2xl sm:text-[1.7rem] font-semibold tracking-[0.04em] text-[#1C1917]">
            {brandName}
          </span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-7 text-sm tracking-[0.04em] text-[#1C1917]"
        >
          <Link
            href="/products"
            className="hover:text-[var(--brand-accent)] transition-colors font-medium"
          >
            Catalogue
          </Link>

          <div className="relative group">
            <button
              type="button"
              className="inline-flex items-center gap-1 hover:text-[var(--brand-accent)] transition-colors font-medium py-2"
            >
              Categories <ChevronDown className="w-3.5 h-3.5" />
            </button>
            <div className="invisible opacity-0 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100 transition-all duration-200 absolute left-0 top-full pt-2 w-60">
              <div className="bg-white border border-[#E7E1D8] shadow-lg p-2">
                {categories.map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/categories/${cat.slug}`}
                    className="block px-3 py-2 text-sm text-[#1C1917] hover:bg-[#F3EFE9] transition-colors"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <div className="relative group">
            <button
              type="button"
              className="inline-flex items-center gap-1 hover:text-[var(--brand-accent)] transition-colors font-medium py-2"
            >
              Collections <ChevronDown className="w-3.5 h-3.5" />
            </button>
            <div className="invisible opacity-0 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100 transition-all duration-200 absolute left-0 top-full pt-2 w-64">
              <div className="bg-white border border-[#E7E1D8] shadow-lg p-2">
                {collections.map((col) => (
                  <Link
                    key={col.id}
                    href={`/collections/${col.slug}`}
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
            className="hover:text-[var(--brand-accent)] transition-colors font-medium"
          >
            Atelier
          </Link>
          <Link
            href="/contact"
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
            className="p-2 text-[#1C1917] hover:text-[var(--brand-accent)] transition-colors"
          >
            <Search className="w-5 h-5" />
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
        <div className="border-t border-[#E7E1D8] bg-white px-4 py-4">
          <form
            onSubmit={handleSearchSubmit}
            className="max-w-2xl mx-auto flex items-center gap-3"
          >
            <Search className="w-4 h-4 text-[#78716C] shrink-0" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search bridal lehengas, Banarasi sarees, fabric, or shade..."
              aria-label="Search products"
              autoFocus
              className="w-full py-2 text-sm bg-transparent border-b border-[#E7E1D8] focus:border-[var(--brand-accent)] focus:outline-none"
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
              className="p-2 text-[#57534E]"
            >
              <X className="w-4 h-4" />
            </button>
          </form>
        </div>
      ) : null}

      {mobileOpen ? (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/40"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
        >
          <div className="bg-[#FAF8F5] w-80 max-w-[85vw] h-full p-6 flex flex-col justify-between overflow-y-auto shadow-2xl">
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
                  <p className="text-[11px] uppercase tracking-[0.15em] text-[#78716C] mb-2">
                    Categories
                  </p>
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
                  <p className="text-[11px] uppercase tracking-[0.15em] text-[#78716C] mb-2">
                    Collections
                  </p>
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
