"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Check, Minus, Plus, Shirt, ShoppingBag } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { Header } from "@/components/Header";
import { formatUsd } from "@/lib/i18n";
import type { Product } from "@/lib/types";

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const { locale, t, addToCart } = useApp();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [imgFailed, setImgFailed] = useState(false);
  const [selectedColor, setSelectedColor] = useState<string>("");
  const [selectedSize, setSelectedSize] = useState<string>("");
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`/api/products/${params.slug}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.product) return;
        const p = data.product as Product;
        setProduct(p);
        const firstColor = p.colors[0]?.code ?? p.variants[0]?.color_code ?? "";
        setSelectedColor(firstColor);
        const firstInStock =
          p.variants.find((v) => v.color_code === firstColor && v.stock > 0) ??
          p.variants.find((v) => v.color_code === firstColor);
        setSelectedSize(firstInStock?.size ?? "");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [params.slug]);

  const variantsForColor = useMemo(() => {
    if (!product) return [];
    return product.variants.filter((v) => v.color_code === selectedColor);
  }, [product, selectedColor]);

  const activeVariant = useMemo(() => {
    return variantsForColor.find((v) => v.size === selectedSize) ?? null;
  }, [variantsForColor, selectedSize]);

  const handleSelectColor = (code: string) => {
    setSelectedColor(code);
    if (!product) return;
    const match =
      product.variants.find((v) => v.color_code === code && v.size === selectedSize && v.stock > 0) ??
      product.variants.find((v) => v.color_code === code && v.stock > 0) ??
      product.variants.find((v) => v.color_code === code);
    setSelectedSize(match?.size ?? "");
    setQty(1);
  };

  const handleAdd = () => {
    if (!product || !activeVariant || activeVariant.stock <= 0) return;
    const colorObj = product.colors.find((c) => c.code === activeVariant.color_code);
    addToCart({
      variantId: activeVariant.id,
      productId: product.id,
      slug: product.slug,
      nameKm: product.name_km,
      nameEn: product.name_en,
      image: product.images[0] ?? "",
      size: activeVariant.size,
      colorCode: activeVariant.color_code,
      colorNameKm: colorObj?.name_km ?? activeVariant.color_code,
      colorNameEn: colorObj?.name_en ?? activeVariant.color_code,
      priceUsd: product.price_usd,
      maxStock: activeVariant.stock,
      qty,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };

  if (loading) {
    return (
      <div className="min-h-screen">
        <Header />
        <div className="mx-auto max-w-lg p-4">
          <div className="aspect-[3/4] animate-pulse rounded-3xl bg-white" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen">
        <Header />
        <div className="mx-auto max-w-lg p-8 text-center space-y-4">
          <p className="text-sm text-[var(--muted)]">{t.noProducts}</p>
          <Link
            href="/"
            className="inline-flex rounded-full bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white"
          >
            {t.startShopping}
          </Link>
        </div>
      </div>
    );
  }

  const name = locale === "km" ? product.name_km : product.name_en;
  const description = locale === "km" ? product.description_km : product.description_en;
  const activeColorObj = product.colors.find((c) => c.code === selectedColor);

  return (
    <div className="min-h-screen pb-28">
      <Header />

      <main className="mx-auto max-w-lg space-y-5 px-4 pt-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-zinc-600 hover:text-zinc-900"
        >
          <ArrowLeft className="h-4 w-4" />
          {t.back}
        </button>

        {/* Image */}
        <div className="overflow-hidden rounded-3xl border border-[var(--line)] bg-[#f1ede7]">
          <div className="aspect-[3/4] w-full">
            {product.images[0] && !imgFailed ? (
              <img
                src={product.images[0]}
                alt={name}
                onError={() => setImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-zinc-400">
                <Shirt className="h-12 w-12" strokeWidth={1.3} />
                <span className="text-xs uppercase tracking-widest">ThanuXLiza</span>
              </div>
            )}
          </div>
        </div>

        {/* Title & Price */}
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-3">
            <h1 className="text-[20px] font-bold leading-snug text-zinc-900">
              {name}
            </h1>
            <div className="shrink-0 text-right">
              <div className="text-[20px] font-bold text-zinc-900">
                {formatUsd(product.price_usd)}
              </div>
              {product.compare_at_price_usd &&
                product.compare_at_price_usd > product.price_usd && (
                  <div className="text-[12px] text-zinc-400 line-through">
                    {formatUsd(product.compare_at_price_usd)}
                  </div>
                )}
            </div>
          </div>
          <p className="text-[13px] leading-relaxed text-[var(--muted)]">
            {description}
          </p>
        </div>

        {/* Color Selector */}
        <div className="space-y-2 rounded-2xl border border-[var(--line)] bg-white p-4">
          <div className="flex items-center justify-between text-[12px]">
            <span className="font-semibold text-zinc-800">{t.selectColor}</span>
            <span className="text-[var(--muted)]">
              {activeColorObj
                ? locale === "km"
                  ? activeColorObj.name_km
                  : activeColorObj.name_en
                : selectedColor}
            </span>
          </div>
          <div className="flex flex-wrap gap-2.5 pt-1">
            {product.colors.map((color) => {
              const active = color.code === selectedColor;
              return (
                <button
                  key={color.code}
                  type="button"
                  onClick={() => handleSelectColor(color.code)}
                  className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-[12px] font-medium transition ${
                    active
                      ? "border-zinc-900 bg-zinc-900 text-white"
                      : "border-[var(--line)] bg-[#faf8f5] text-zinc-700"
                  }`}
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full border border-black/15"
                    style={{ backgroundColor: color.hex }}
                  />
                  {locale === "km" ? color.name_km : color.name_en}
                </button>
              );
            })}
          </div>

          {/* Size Selector */}
          <div className="pt-3">
            <div className="mb-2 flex items-center justify-between text-[12px]">
              <span className="font-semibold text-zinc-800">{t.selectSize}</span>
              {activeVariant && (
                <span
                  className={`text-[11px] font-medium ${
                    activeVariant.stock === 0
                      ? "text-rose-600"
                      : activeVariant.stock <= 5
                        ? "text-amber-700"
                        : "text-emerald-700"
                  }`}
                >
                  {activeVariant.stock === 0
                    ? t.outOfStock
                    : `${t.inStock}: ${activeVariant.stock}`}
                </span>
              )}
            </div>
            <div className="grid grid-cols-4 gap-2">
              {variantsForColor.map((v) => {
                const selected = v.size === selectedSize;
                const soldOut = v.stock <= 0;
                return (
                  <button
                    key={v.id}
                    type="button"
                    disabled={soldOut}
                    onClick={() => {
                      setSelectedSize(v.size);
                      setQty(1);
                    }}
                    className={`rounded-xl border py-2.5 text-[13px] font-semibold transition ${
                      soldOut
                        ? "cursor-not-allowed border-zinc-200 bg-zinc-100 text-zinc-400 line-through"
                        : selected
                          ? "border-zinc-900 bg-zinc-900 text-white"
                          : "border-[var(--line)] bg-white text-zinc-800 hover:border-zinc-400"
                    }`}
                  >
                    {v.size}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity */}
          <div className="flex items-center justify-between pt-4">
            <span className="text-[12px] font-semibold text-zinc-800">
              {t.quantity}
            </span>
            <div className="flex items-center gap-3 rounded-full border border-[var(--line)] bg-[#faf8f5] px-2 py-1">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-zinc-800 shadow-sm"
                aria-label="Decrease quantity"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-6 text-center text-[13px] font-bold">{qty}</span>
              <button
                type="button"
                onClick={() =>
                  setQty((q) =>
                    Math.min(activeVariant?.stock ?? 1, q + 1)
                  )
                }
                className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-zinc-800 shadow-sm"
                aria-label="Increase quantity"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Sticky Add to Bag Bar */}
      <div className="fixed inset-x-0 bottom-0 z-50 border-t border-[var(--line)] bg-[#faf8f5]/95 p-4 backdrop-blur-md">
        <div className="mx-auto flex max-w-lg items-center gap-3">
          <button
            type="button"
            disabled={!activeVariant || activeVariant.stock <= 0}
            onClick={handleAdd}
            className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-zinc-900 py-3.5 text-[14px] font-bold text-white transition active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-zinc-300"
          >
            {added ? (
              <>
                <Check className="h-4 w-4" />
                {t.addedToBag}
              </>
            ) : !activeVariant || activeVariant.stock <= 0 ? (
              t.outOfStock
            ) : (
              <>
                <ShoppingBag className="h-4 w-4" />
                {t.addToBag} — {formatUsd(product.price_usd * qty)}
              </>
            )}
          </button>

          {added && (
            <Link
              href="/cart"
              className="rounded-2xl border border-zinc-900 bg-white px-4 py-3.5 text-[13px] font-bold text-zinc-900"
            >
              {t.viewBag}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
