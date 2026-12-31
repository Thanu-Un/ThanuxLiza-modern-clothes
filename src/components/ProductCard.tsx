"use client";

import Link from "next/link";
import { useState } from "react";
import { Shirt } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { formatUsd } from "@/lib/i18n";
import type { Product } from "@/lib/types";

export function ProductCard({ product }: { product: Product }) {
  const { locale, t } = useApp();
  const [imgFailed, setImgFailed] = useState(false);

  const name = locale === "km" ? product.name_km : product.name_en;
  const totalStock = product.variants.reduce((sum, v) => sum + v.stock, 0);
  const hasDiscount =
    product.compare_at_price_usd !== null &&
    product.compare_at_price_usd > product.price_usd;
  const discountPct = hasDiscount
    ? Math.round(
        ((product.compare_at_price_usd! - product.price_usd) /
          product.compare_at_price_usd!) *
          100
      )
    : 0;

  return (
    <Link
      href={`/product/${product.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--line)] bg-white transition hover:border-zinc-300 active:scale-[0.985]"
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#f1ede7]">
        {product.images[0] && !imgFailed ? (
          <img
            src={product.images[0]}
            alt={name}
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-zinc-400">
            <Shirt className="h-8 w-8" strokeWidth={1.5} />
            <span className="text-[11px] uppercase tracking-widest">ThanuXLiza</span>
          </div>
        )}

        <div className="absolute left-2.5 top-2.5 flex flex-col gap-1">
          {hasDiscount && (
            <span className="rounded-full bg-[var(--accent)] px-2 py-0.5 text-[10px] font-bold text-white">
              -{discountPct}%
            </span>
          )}
          {totalStock === 0 && (
            <span className="rounded-full bg-zinc-900/85 px-2 py-0.5 text-[10px] font-semibold text-white">
              {t.outOfStock}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <div className="flex items-center gap-1">
          {product.colors.slice(0, 4).map((color) => (
            <span
              key={color.code}
              title={locale === "km" ? color.name_km : color.name_en}
              className="h-2.5 w-2.5 rounded-full border border-black/15"
              style={{ backgroundColor: color.hex }}
            />
          ))}
        </div>

        <h3 className="line-clamp-2 text-[13px] font-medium leading-snug text-zinc-900">
          {name}
        </h3>

        <div className="mt-auto flex items-baseline gap-1.5 pt-0.5">
          <span className="text-[14px] font-bold text-zinc-900">
            {formatUsd(product.price_usd)}
          </span>
          {hasDiscount && (
            <span className="text-[11px] text-zinc-400 line-through">
              {formatUsd(product.compare_at_price_usd!)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
