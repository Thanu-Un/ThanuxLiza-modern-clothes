"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Upload } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { Header } from "@/components/Header";
import { formatUsd } from "@/lib/i18n";
import type { Order } from "@/lib/types";

const STATUS_BADGE: Record<string, string> = {
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  confirmed: "bg-blue-50 text-blue-800 border-blue-200",
  delivering: "bg-indigo-50 text-indigo-800 border-indigo-200",
  done: "bg-emerald-50 text-emerald-800 border-emerald-200",
  cancelled: "bg-rose-50 text-rose-800 border-rose-200",
};

export default function OrdersPage() {
  const { locale, t, apiFetch } = useApp();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const loadOrders = useCallback(() => {
    setLoading(true);
    apiFetch("/api/orders/my")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? "Unable to load orders");
          return;
        }
        setOrders(data.orders ?? []);
      })
      .catch(() => setError("Network error"))
      .finally(() => setLoading(false));
  }, [apiFetch]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleUploadReceipt = async (orderId: string, file: File) => {
    setUploadingId(orderId);
    try {
      const form = new FormData();
      form.append("orderId", orderId);
      form.append("file", file);
      const res = await apiFetch("/api/uploads/receipt", {
        method: "POST",
        body: form,
      });
      if (res.ok) {
        loadOrders();
      }
    } finally {
      setUploadingId(null);
    }
  };

  return (
    <div className="min-h-screen pb-16">
      <Header />

      <main className="mx-auto max-w-lg space-y-4 px-4 pt-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-zinc-600"
        >
          <ArrowLeft className="h-4 w-4" />
          {t.back}
        </Link>

        <h1 className="text-[20px] font-bold text-zinc-900">{t.myOrders}</h1>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[12px] text-rose-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <div key={i} className="h-32 animate-pulse rounded-2xl bg-white" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="space-y-4 rounded-3xl border border-[var(--line)] bg-white p-10 text-center">
            <p className="text-[13px] text-[var(--muted)]">{t.noOrders}</p>
            <Link
              href="/"
              className="inline-flex rounded-full bg-zinc-900 px-5 py-2.5 text-[13px] font-semibold text-white"
            >
              {t.startShopping}
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map((order) => (
              <div
                key={order.id}
                className="space-y-3 rounded-2xl border border-[var(--line)] bg-white p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-[13px] font-bold text-zinc-900">
                      {order.order_code}
                    </p>
                    <p className="text-[11px] text-[var(--muted)]">
                      {new Date(order.created_at).toLocaleString()}
                    </p>
                  </div>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${STATUS_BADGE[order.status] ?? ""}`}
                  >
                    {t.status[order.status]}
                  </span>
                </div>

                <div className="space-y-1 border-t border-[var(--line)] pt-2 text-[12px]">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex justify-between gap-2">
                      <span className="text-zinc-700">
                        {locale === "km" ? item.product_name_km : item.product_name_en}{" "}
                        <span className="text-[var(--muted)]">
                          ({item.size}) ×{item.qty}
                        </span>
                      </span>
                      <span className="font-medium text-zinc-900">
                        {formatUsd(Number(item.line_total_usd))}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between border-t border-[var(--line)] pt-2 text-[13px]">
                  <span className="text-[11px] text-[var(--muted)]">
                    {order.payment_method} · {t.paymentStatus[order.payment_status]}
                  </span>
                  <span className="font-bold text-zinc-900">
                    {formatUsd(Number(order.total_usd))}
                  </span>
                </div>

                {order.payment_method === "KHQR" &&
                  order.payment_status === "unpaid" &&
                  order.status !== "cancelled" && (
                    <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-400 bg-[#faf8f5] py-2.5 text-[12px] font-semibold text-zinc-800 hover:bg-zinc-100">
                      <Upload className="h-3.5 w-3.5" />
                      {uploadingId === order.id ? t.uploading : t.uploadReceiptNow}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="sr-only"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleUploadReceipt(order.id, file);
                        }}
                      />
                    </label>
                  )}

                {order.payment_status === "pending_verification" && (
                  <p className="rounded-xl bg-amber-50 px-3 py-1.5 text-center text-[11px] font-medium text-amber-800">
                    {t.receiptSubmitted}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
