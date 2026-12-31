"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Search, ShoppingBag, Sparkles, X } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { Header } from "@/components/Header";
import { ProductCard } from "@/components/ProductCard";
import { formatUsd } from "@/lib/i18n";
import type { Category, Product, ShopSettings } from "@/lib/types";

export default function ShopHomePage() {
  const { locale, t, cartCount, cartSubtotal } = useApp();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<ShopSettings | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/products")
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setCategories(data.categories ?? []);
        setProducts(data.products ?? []);
        setSettings(data.settings ?? null);
        setIsDemoMode(Boolean(data.isDemoMode));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const catOk =
        selectedCategory === "all" || p.category_id === selectedCategory;
      const queryOk =
        !q ||
        p.name_en.toLowerCase().includes(q) ||
        p.name_km.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q);
      return catOk && queryOk;
    });
  }, [products, selectedCategory, search]);

  return (
    <div className="min-h-screen pb-24">
      <Header />

      <main className="mx-auto max-w-lg space-y-5 px-4 pt-4">
        {isDemoMode && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-900">
            {t.demoBanner}
          </div>
        )}

        {/* Editorial Hero Card */}
        <section className="relative overflow-hidden rounded-3xl bg-zinc-900 p-6 text-white">
          <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-[var(--accent)]/40 blur-3xl" />
          <div className="relative z-10 max-w-[260px] space-y-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-amber-100">
              <Sparkles className="h-3 w-3" />
              {t.heroTag}
            </span>
            <h1 className="whitespace-pre-line text-[24px] font-bold leading-tight tracking-tight">
              {t.heroTitle}
            </h1>
            <p className="text-[12px] leading-relaxed text-zinc-300">
              {t.heroDesc}
            </p>
            {settings && settings.free_delivery_threshold_usd > 0 && (
              <p className="pt-1 text-[11px] font-medium text-amber-200">
                {locale === "km"
                  ? `ដឹកឥតគិតថ្លៃសម្រាប់ការទិញចាប់ពី ${formatUsd(settings.free_delivery_threshold_usd)}`
                  : `Free delivery on orders ${formatUsd(settings.free_delivery_threshold_usd)}+`}
              </p>
            )}
          </div>
        </section>

        {/* Search */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full rounded-2xl border border-[var(--line)] bg-white py-2.5 pl-10 pr-9 text-[13px] outline-none transition focus:border-zinc-400"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Category Pills */}
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`shrink-0 rounded-full px-4 py-1.5 text-[12px] font-medium transition ${
              selectedCategory === "all"
                ? "bg-zinc-900 text-white"
                : "border border-[var(--line)] bg-white text-zinc-700 hover:border-zinc-400"
            }`}
          >
            {t.all}
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-[12px] font-medium transition ${
                selectedCategory === cat.id
                  ? "bg-zinc-900 text-white"
                  : "border border-[var(--line)] bg-white text-zinc-700 hover:border-zinc-400"
              }`}
            >
              {locale === "km" ? cat.name_km : cat.name_en}
            </button>
          ))}
        </div>

        {/* Product Grid */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-bold text-zinc-900">
              {selectedCategory === "all" && !search ? t.newArrivals : t.featured}
            </h2>
            <span className="text-[12px] text-[var(--muted)]">
              {filteredProducts.length}
            </span>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 gap-3">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="aspect-[3/4.6] animate-pulse rounded-2xl border border-[var(--line)] bg-white"
                />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="rounded-2xl border border-[var(--line)] bg-white py-12 text-center text-[13px] text-[var(--muted)]">
              {t.noProducts}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Floating Bag Bar */}
      {cartCount > 0 && (
        <div className="fixed inset-x-0 bottom-4 z-50 mx-auto max-w-lg px-4">
          <Link
            href="/cart"
            className="flex items-center justify-between rounded-2xl bg-zinc-900 px-4 py-3.5 text-white shadow-xl shadow-black/20 transition active:scale-[0.99]"
          >
            <div className="flex items-center gap-2.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--accent)] text-[12px] font-bold">
                {cartCount}
              </div>
              <span className="text-[13px] font-semibold">{t.viewBag}</span>
            </div>
            <div className="flex items-center gap-1.5 text-[14px] font-bold">
              <span>{formatUsd(cartSubtotal)}</span>
              <ArrowRight className="h-4 w-4" />
            </div>
          </Link>
        </div>
      )}
    </div>
  );
}
