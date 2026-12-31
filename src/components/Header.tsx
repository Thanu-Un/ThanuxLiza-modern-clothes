"use client";

import Link from "next/link";
import { Package, ShieldCheck, ShoppingBag } from "lucide-react";
import { useApp } from "@/components/AppProvider";

export function Header() {
  const { locale, setLocale, cartCount } = useApp();

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[#faf8f5]/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-lg items-center justify-between px-4">
        <Link href="/" className="flex flex-col leading-tight">
          <span className="text-[15px] font-bold tracking-[0.08em] text-zinc-900">
            THANU<span className="text-[var(--accent)]">X</span>LIZA
          </span>
          <span className="text-[10px] tracking-[0.14em] text-[var(--muted)] uppercase">
            Modern Clothes
          </span>
        </Link>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setLocale(locale === "km" ? "en" : "km")}
            className="rounded-full border border-[var(--line)] bg-white px-2.5 py-1 text-[11px] font-semibold text-zinc-700 transition hover:border-zinc-400 active:scale-95"
            aria-label="Switch language"
          >
            {locale === "km" ? "EN" : "ខ្មែរ"}
          </button>

          <Link
            href="/orders"
            className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-700 transition hover:bg-white"
            aria-label="My Orders"
          >
            <Package className="h-[18px] w-[18px]" strokeWidth={1.8} />
          </Link>

          <Link
            href="/admin"
            className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-700 transition hover:bg-white"
            aria-label="Admin Dashboard"
          >
            <ShieldCheck className="h-[18px] w-[18px]" strokeWidth={1.8} />
          </Link>

          <Link
            href="/cart"
            className="relative flex h-9 w-9 items-center justify-center rounded-full bg-zinc-900 text-white transition active:scale-95"
            aria-label="Shopping Bag"
          >
            <ShoppingBag className="h-[17px] w-[17px]" strokeWidth={1.8} />
            {cartCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[10px] font-bold text-white">
                {cartCount}
              </span>
            )}
          </Link>
        </div>
      </div>
    </header>
  );
}
