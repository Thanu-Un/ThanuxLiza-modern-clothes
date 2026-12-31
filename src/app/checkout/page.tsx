"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Banknote,
  CheckCircle2,
  QrCode,
  Upload,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { Header } from "@/components/Header";
import {
  formatUsd,
  PROVINCE_LABELS_KM,
  PROVINCES,
} from "@/lib/i18n";
import type { Order, PaymentMethod, ShopSettings } from "@/lib/types";

export default function CheckoutPage() {
  const { locale, t, cart, cartSubtotal, clearCart, apiFetch, tgUserName, haptic } =
    useApp();

  const [settings, setSettings] = useState<ShopSettings | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [province, setProvince] = useState<string>("Phnom Penh");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("KHQR");
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (tgUserName && !customerName) {
      setCustomerName(tgUserName);
    }
  }, [tgUserName, customerName]);

  useEffect(() => {
    fetch("/api/products")
      .then((res) => res.json())
      .then((data) => setSettings(data.settings ?? null))
      .catch(() => null);
  }, []);

  const threshold = settings?.free_delivery_threshold_usd ?? 40;
  const deliveryFee =
    threshold > 0 && cartSubtotal >= threshold
      ? 0
      : province === "Phnom Penh"
        ? (settings?.phnom_penh_delivery_usd ?? 1.5)
        : (settings?.province_delivery_usd ?? 2.5);
  const estimatedTotal = cartSubtotal + deliveryFee;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;

    setError("");
    setSubmitting(true);

    try {
      const res = await apiFetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: customerName.trim(),
          phone: phone.trim(),
          province,
          address: address.trim(),
          note: note.trim() || null,
          payment_method: paymentMethod,
          items: cart.map((item) => ({
            variant_id: item.variantId,
            qty: item.qty,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to place order");
        haptic("error");
        return;
      }

      let order = data.order as Order;

      // Upload KHQR receipt immediately if selected
      if (paymentMethod === "KHQR" && receiptFile) {
        const form = new FormData();
        form.append("orderId", order.id);
        form.append("file", receiptFile);
        const upRes = await apiFetch("/api/uploads/receipt", {
          method: "POST",
          body: form,
        });
        if (upRes.ok) {
          const upData = await upRes.json();
          order = upData.order as Order;
        }
      }

      setCreatedOrder(order);
      clearCart();
      haptic("success");
    } catch {
      setError("Network error. Please try again.");
      haptic("error");
    } finally {
      setSubmitting(false);
    }
  };

  if (createdOrder) {
    return (
      <div className="min-h-screen">
        <Header />
        <main className="mx-auto max-w-lg px-4 pt-8">
          <div className="space-y-4 rounded-3xl border border-[var(--line)] bg-white p-6 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h1 className="text-[20px] font-bold text-zinc-900">
              {t.orderSuccessTitle}
            </h1>
            <p className="text-[13px] text-[var(--muted)]">{t.orderSuccessDesc}</p>

            <div className="rounded-2xl bg-[#faf8f5] p-4 text-left text-[13px] space-y-1.5">
              <div className="flex justify-between">
                <span className="text-[var(--muted)]">{t.orderCodeLabel}</span>
                <span className="font-mono font-bold text-zinc-900">
                  {createdOrder.order_code}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--muted)]">{t.paymentMethod}</span>
                <span className="font-semibold">{createdOrder.payment_method}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--muted)]">{t.total}</span>
                <span className="font-bold text-zinc-900">
                  {formatUsd(Number(createdOrder.total_usd))}
                </span>
              </div>
            </div>

            <div className="flex gap-2.5 pt-2">
              <Link
                href="/orders"
                className="flex-1 rounded-2xl border border-zinc-900 bg-white py-3 text-[13px] font-bold text-zinc-900"
              >
                {t.myOrders}
              </Link>
              <Link
                href="/"
                className="flex-1 rounded-2xl bg-zinc-900 py-3 text-[13px] font-bold text-white"
              >
                {t.startShopping}
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-12">
      <Header />

      <main className="mx-auto max-w-lg px-4 pt-4">
        <Link
          href="/cart"
          className="mb-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-zinc-600"
        >
          <ArrowLeft className="h-4 w-4" />
          {t.back}
        </Link>

        <h1 className="mb-4 text-[20px] font-bold text-zinc-900">
          {t.checkoutTitle}
        </h1>

        {cart.length === 0 ? (
          <div className="rounded-2xl border border-[var(--line)] bg-white p-8 text-center">
            <p className="mb-4 text-sm text-[var(--muted)]">{t.emptyCart}</p>
            <Link
              href="/"
              className="inline-flex rounded-full bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white"
            >
              {t.startShopping}
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Delivery Form */}
            <div className="space-y-3 rounded-2xl border border-[var(--line)] bg-white p-4">
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-zinc-700">
                  {t.customerName} *
                </label>
                <input
                  required
                  minLength={2}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full rounded-xl border border-[var(--line)] bg-[#faf8f5] px-3 py-2.5 text-[13px] outline-none focus:border-zinc-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-semibold text-zinc-700">
                  {t.phone} *
                </label>
                <input
                  required
                  type="tel"
                  placeholder="012 345 678"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl border border-[var(--line)] bg-[#faf8f5] px-3 py-2.5 text-[13px] outline-none focus:border-zinc-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-semibold text-zinc-700">
                  {t.province} *
                </label>
                <select
                  value={province}
                  onChange={(e) => setProvince(e.target.value)}
                  className="w-full rounded-xl border border-[var(--line)] bg-[#faf8f5] px-3 py-2.5 text-[13px] outline-none focus:border-zinc-500"
                >
                  {PROVINCES.map((prov) => (
                    <option key={prov} value={prov}>
                      {locale === "km" ? `${PROVINCE_LABELS_KM[prov]} (${prov})` : prov}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-semibold text-zinc-700">
                  {t.address} *
                </label>
                <textarea
                  required
                  rows={2}
                  minLength={5}
                  placeholder={t.addressPlaceholder}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full rounded-xl border border-[var(--line)] bg-[#faf8f5] px-3 py-2.5 text-[13px] outline-none focus:border-zinc-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-semibold text-zinc-700">
                  {t.note}
                </label>
                <input
                  placeholder={t.notePlaceholder}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full rounded-xl border border-[var(--line)] bg-[#faf8f5] px-3 py-2.5 text-[13px] outline-none focus:border-zinc-500"
                />
              </div>
            </div>

            {/* Payment Method */}
            <div className="space-y-3 rounded-2xl border border-[var(--line)] bg-white p-4">
              <p className="text-[13px] font-bold text-zinc-900">
                {t.paymentMethod}
              </p>

              <button
                type="button"
                onClick={() => setPaymentMethod("KHQR")}
                className={`flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition ${
                  paymentMethod === "KHQR"
                    ? "border-zinc-900 bg-[#faf8f5]"
                    : "border-[var(--line)] bg-white"
                }`}
              >
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-700">
                  <QrCode className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[13px] font-bold text-zinc-900">
                    {t.khqrTitle}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--muted)]">
                    {t.khqrDesc}
                  </p>
                </div>
              </button>

              {paymentMethod === "KHQR" && (
                <div className="space-y-3 rounded-2xl border border-dashed border-zinc-300 bg-[#faf8f5] p-4 text-center">
                  <div className="mx-auto flex w-44 flex-col items-center gap-2 rounded-2xl border border-[var(--line)] bg-white p-3">
                    <div className="w-full rounded-lg bg-[#e1232e] py-1 text-[11px] font-bold tracking-widest text-white">
                      KHQR
                    </div>
                    {settings?.khqr_image_url ? (
                      <img
                        src={settings.khqr_image_url}
                        alt="KHQR Code"
                        className="h-32 w-32 object-contain"
                      />
                    ) : (
                      <div className="flex h-32 w-32 flex-col items-center justify-center rounded-xl bg-zinc-100 text-zinc-500">
                        <QrCode className="h-12 w-12" />
                        <span className="mt-1 text-[10px]">
                          {locale === "km" ? "ដាក់រូប KHQR ក្នុង DB" : "Set KHQR image"}
                        </span>
                      </div>
                    )}
                    <div className="text-[11px] leading-tight">
                      <p className="font-bold text-zinc-900">
                        {settings?.khqr_account_name ?? "THANUXLIZA STORE"}
                      </p>
                      <p className="font-mono text-zinc-600">
                        {settings?.khqr_account_number ?? "000 123 456"}
                      </p>
                      <p className="text-[10px] text-[var(--muted)]">
                        {settings?.khqr_bank_name ?? "ABA Bank (KHQR)"}
                      </p>
                    </div>
                  </div>

                  <p className="text-[12px] font-bold text-zinc-900">
                    {locale === "km"
                      ? `ទឹកប្រាក់ត្រូវបង់: ${formatUsd(estimatedTotal)}`
                      : `Amount to transfer: ${formatUsd(estimatedTotal)}`}
                  </p>

                  <label className="flex cursor-pointer flex-col items-center gap-1 rounded-xl border border-[var(--line)] bg-white px-3 py-3 transition hover:border-zinc-400">
                    <Upload className="h-4 w-4 text-[var(--accent)]" />
                    <span className="text-[12px] font-semibold text-zinc-800">
                      {receiptFile ? `${t.receiptSelected}: ${receiptFile.name}` : t.uploadReceipt}
                    </span>
                    <span className="text-[10px] text-[var(--muted)]">
                      {t.uploadReceiptHint}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0] ?? null;
                        setReceiptFile(file);
                      }}
                    />
                  </label>
                </div>
              )}

              <button
                type="button"
                onClick={() => setPaymentMethod("COD")}
                className={`flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition ${
                  paymentMethod === "COD"
                    ? "border-zinc-900 bg-[#faf8f5]"
                    : "border-[var(--line)] bg-white"
                }`}
              >
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <Banknote className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[13px] font-bold text-zinc-900">
                    {t.codTitle}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--muted)]">
                    {t.codDesc}
                  </p>
                </div>
              </button>
            </div>

            {/* Order Totals */}
            <div className="space-y-2 rounded-2xl border border-[var(--line)] bg-white p-4 text-[13px]">
              <div className="flex justify-between text-[var(--muted)]">
                <span>{t.subtotal}</span>
                <span>{formatUsd(cartSubtotal)}</span>
              </div>
              <div className="flex justify-between text-[var(--muted)]">
                <span>{t.deliveryFee}</span>
                <span>
                  {deliveryFee === 0 ? t.freeDelivery : formatUsd(deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[var(--line)] pt-2 text-[15px] font-bold text-zinc-900">
                <span>{t.total}</span>
                <span>{formatUsd(estimatedTotal)}</span>
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[12px] text-rose-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-2xl bg-zinc-900 py-3.5 text-[14px] font-bold text-white shadow-lg shadow-black/15 transition active:scale-[0.99] disabled:opacity-60"
            >
              {submitting
                ? t.placingOrder
                : `${t.placeOrder} · ${formatUsd(estimatedTotal)}`}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
