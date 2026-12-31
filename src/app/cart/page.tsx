"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Minus, Plus, Shirt, Trash2 } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { Header } from "@/components/Header";
import { formatUsd } from "@/lib/i18n";
import type { ShopSettings } from "@/lib/types";

export default function CartPage() {
  const { locale, t, cart, cartSubtotal, updateQty, removeFromCart } = useApp();
  const [settings, setSettings] = useState<ShopSettings | null>(null);

  useEffect(() => {
    fetch("/api/products")
      .then((res) => res.json())
      .then((data) => setSettings(data.settings ?? null))
      .catch(() => null);
  }, []);

  const threshold = settings?.free_delivery_threshold_usd ?? 40;
  const remaining = Math.max(0, threshold - cartSubtotal);
  const progressPct = threshold > 0 ? Math.min(100, (cartSubtotal / threshold) * 100) : 100;

  return (
    <div className="min-h-screen pb-28">
      <Header />

      <main className="mx-auto max-w-lg space-y-4 px-4 pt-5">
        <h1 className="text-[20px] font-bold text-zinc-900">{t.cartTitle}</h1>

        {cart.length === 0 ? (
          <div className="space-y-4 rounded-3xl border border-[var(--line)] bg-white p-10 text-center">
            <p className="text-[14px] text-[var(--muted)]">{t.emptyCart}</p>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full bg-zinc-900 px-6 py-2.5 text-[13px] font-semibold text-white"
            >
              {t.startShopping}
            </Link>
          </div>
        ) : (
          <>
            {/* Free delivery progress */}
            {threshold > 0 && (
              <div className="space-y-2 rounded-2xl border border-[var(--line)] bg-white p-3.5">
                <p className="text-[12px] font-medium text-zinc-700">
                  {remaining === 0
                    ? t.freeDeliveryUnlocked
                    : t.freeDeliveryHint.replace("{amount}", formatUsd(remaining))}
                </p>
                <div className="h-1.5 overflow-hidden rounded-full bg-[#efeae2]">
                  <div
                    className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            )}

            {/* Items */}
            <div className="space-y-3">
              {cart.map((item) => (
                <div
                  key={item.variantId}
                  className="flex gap-3 rounded-2xl border border-[var(--line)] bg-white p-3"
                >
                  <Link
                    href={`/product/${item.slug}`}
                    className="h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-[#f1ede7]"
                  >
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={locale === "km" ? item.nameKm : item.nameEn}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-zinc-400">
                        <Shirt className="h-6 w-6" />
                      </div>
                    )}
                  </Link>

                  <div className="flex flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/product/${item.slug}`}
                        className="line-clamp-2 text-[13px] font-semibold leading-snug text-zinc-900"
                      >
                        {locale === "km" ? item.nameKm : item.nameEn}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.variantId)}
                        className="text-zinc-400 hover:text-rose-600"
                        aria-label="Remove item"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <p className="mt-0.5 text-[11px] text-[var(--muted)]">
                      {locale === "km" ? item.colorNameKm : item.colorNameEn} · {item.size}
                    </p>

                    <div className="mt-auto flex items-center justify-between pt-2">
                      <span className="text-[14px] font-bold text-zinc-900">
                        {formatUsd(item.priceUsd * item.qty)}
                      </span>
                      <div className="flex items-center gap-2 rounded-full border border-[var(--line)] bg-[#faf8f5] px-1.5 py-0.5">
                        <button
                          type="button"
                          onClick={() => updateQty(item.variantId, item.qty - 1)}
                          className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-zinc-800 shadow-sm"
                          aria-label="Decrease"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-5 text-center text-[12px] font-bold">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQty(item.variantId, item.qty + 1)}
                          className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-zinc-800 shadow-sm"
                          aria-label="Increase"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Summary */}
            <div className="space-y-2 rounded-2xl border border-[var(--line)] bg-white p-4 text-[13px]">
              <div className="flex justify-between text-[var(--muted)]">
                <span>{t.subtotal}</span>
                <span className="font-semibold text-zinc-900">
                  {formatUsd(cartSubtotal)}
                </span>
              </div>
              <div className="flex justify-between text-[var(--muted)]">
                <span>{t.deliveryFee}</span>
                <span>
                  {remaining === 0
                    ? t.freeDelivery
                    : locale === "km"
                      ? "គណនានៅ Checkout"
                      : "Calculated at checkout"}
                </span>
              </div>
            </div>
          </>
        )}
      </main>

      {cart.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-50 border-t border-[var(--line)] bg-[#faf8f5]/95 p-4 backdrop-blur-md">
          <div className="mx-auto max-w-lg">
            <Link
              href="/checkout"
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-zinc-900 py-3.5 text-[14px] font-bold text-white shadow-lg shadow-black/15 active:scale-[0.99]"
            >
              <span>{t.checkout}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
