"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Download,
  ExternalLink,
  Plus,
  RefreshCw,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { Header } from "@/components/Header";
import { formatUsd } from "@/lib/i18n";
import type {
  Category,
  DailyReportSummary,
  Order,
  OrderStatus,
  Product,
} from "@/lib/types";

type TabKey = "report" | "orders" | "products";

export default function AdminDashboardPage() {
  const { locale, t, apiFetch, initData } = useApp();
  const [tab, setTab] = useState<TabKey>("report");
  const [report, setReport] = useState<DailyReportSummary | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orderFilter, setOrderFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);

  // Add product form state
  const [newNameKm, setNewNameKm] = useState("");
  const [newNameEn, setNewNameEn] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [newCost, setNewCost] = useState("");
  const [newCategoryId, setNewCategoryId] = useState("");
  const [newImageUrl, setNewImageUrl] = useState("");
  const [newStock, setNewStock] = useState("10");

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [repRes, ordRes, prodRes] = await Promise.all([
        apiFetch("/api/admin/overview"),
        apiFetch(`/api/admin/orders?status=${orderFilter}`),
        apiFetch("/api/admin/products"),
      ]);

      if (!repRes.ok) {
        const d = await repRes.json().catch(() => ({}));
        setError(d.error ?? "Admin access denied.");
        return;
      }

      const [repData, ordData, prodData] = await Promise.all([
        repRes.json(),
        ordRes.json(),
        prodRes.json(),
      ]);

      setReport(repData.report ?? null);
      setOrders(ordData.orders ?? []);
      setProducts(prodData.products ?? []);
      setCategories(prodData.categories ?? []);
      if (!newCategoryId && prodData.categories?.[0]?.id) {
        setNewCategoryId(prodData.categories[0].id);
      }
    } catch {
      setError("Network error while loading admin data.");
    } finally {
      setLoading(false);
    }
  }, [apiFetch, orderFilter, newCategoryId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleOrderUpdate = async (
    orderId: string,
    patch: { status?: OrderStatus; payment_status?: "paid" | "unpaid" | "refunded" }
  ) => {
    const res = await apiFetch(`/api/admin/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) loadAll();
  };

  const handleToggleProduct = async (product: Product) => {
    const res = await apiFetch(`/api/admin/products/${product.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !product.is_active }),
    });
    if (res.ok) loadAll();
  };

  const handleExportCsv = async () => {
    const res = await apiFetch("/api/admin/export", {
      headers: initData ? { "x-telegram-init-data": initData } : undefined,
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `thanuxliza-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const stockNum = Math.max(0, Number(newStock) || 0);
    const res = await apiFetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        category_id: newCategoryId || null,
        slug: newSlug.trim().toLowerCase(),
        name_km: newNameKm.trim(),
        name_en: newNameEn.trim(),
        description_km: "",
        description_en: "",
        price_usd: Number(newPrice),
        cost_price_usd: Number(newCost) || 0,
        images: [newImageUrl.trim()],
        colors: [{ code: "black", name_km: "ខ្មៅ", name_en: "Black", hex: "#18181b" }],
        variants: [
          { size: "S", color_code: "black", stock: stockNum },
          { size: "M", color_code: "black", stock: stockNum },
          { size: "L", color_code: "black", stock: stockNum },
        ],
        is_featured: false,
      }),
    });

    if (res.ok) {
      setShowAddForm(false);
      setNewNameKm("");
      setNewNameEn("");
      setNewSlug("");
      setNewPrice("");
      setNewCost("");
      setNewImageUrl("");
      loadAll();
    } else {
      const d = await res.json().catch(() => ({}));
      setError(d.error ?? "Failed to add product");
    }
  };

  return (
    <div className="min-h-screen pb-16">
      <Header />

      <main className="mx-auto max-w-lg space-y-4 px-4 pt-4">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-zinc-600"
          >
            <ArrowLeft className="h-4 w-4" />
            {t.back}
          </Link>
          <button
            type="button"
            onClick={loadAll}
            className="inline-flex items-center gap-1 rounded-full border border-[var(--line)] bg-white px-3 py-1 text-[11px] font-semibold text-zinc-700"
          >
            <RefreshCw className="h-3 w-3" />
            Refresh
          </button>
        </div>

        <h1 className="text-[20px] font-bold text-zinc-900">{t.adminTitle}</h1>

        {report?.isDemoMode && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
            {t.demoBanner}
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-[12px] text-rose-700">
            {error}
          </div>
        )}

        {/* Tabs */}
        <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-[var(--line)] bg-white p-1">
          {(
            [
              ["report", t.tabReport],
              ["orders", `${t.tabOrders} (${orders.length})`],
              ["products", t.tabProducts],
            ] as Array<[TabKey, string]>
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`rounded-xl py-2 text-[12px] font-semibold transition ${
                tab === key
                  ? "bg-zinc-900 text-white"
                  : "text-zinc-600 hover:bg-[#faf8f5]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {loading && !report ? (
          <div className="h-48 animate-pulse rounded-2xl bg-white" />
        ) : (
          <>
            {/* REPORT TAB */}
            {tab === "report" && report && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-[var(--line)] bg-white p-4">
                    <p className="text-[11px] text-[var(--muted)]">{t.todayRevenue}</p>
                    <p className="mt-1 text-[20px] font-bold text-zinc-900">
                      {formatUsd(report.todayRevenueUsd)}
                    </p>
                    <p className="mt-1 text-[10px] text-[var(--muted)]">
                      KHQR {formatUsd(report.khqrTotalUsd)} · COD{" "}
                      {formatUsd(report.codTotalUsd)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[var(--line)] bg-white p-4">
                    <p className="text-[11px] text-[var(--muted)]">{t.todayProfit}</p>
                    <p className="mt-1 text-[20px] font-bold text-emerald-700">
                      {formatUsd(report.todayProfitUsd)}
                    </p>
                    <p className="mt-1 text-[10px] text-[var(--muted)]">
                      All-time {formatUsd(report.totalProfitAllTime)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[var(--line)] bg-white p-4">
                    <p className="text-[11px] text-[var(--muted)]">{t.todayOrders}</p>
                    <p className="mt-1 text-[20px] font-bold text-zinc-900">
                      {report.todayOrders}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[var(--line)] bg-white p-4">
                    <p className="text-[11px] text-[var(--muted)]">{t.pendingVerify}</p>
                    <p className="mt-1 text-[20px] font-bold text-amber-700">
                      {report.pendingVerificationCount}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-zinc-900 py-3 text-[13px] font-bold text-white"
                >
                  <Download className="h-4 w-4" />
                  {t.exportCsv}
                </button>

                {/* Top Products */}
                <div className="space-y-2 rounded-2xl border border-[var(--line)] bg-white p-4">
                  <h2 className="text-[13px] font-bold text-zinc-900">
                    {t.topProducts}
                  </h2>
                  {report.topProducts.length === 0 ? (
                    <p className="text-[12px] text-[var(--muted)]">—</p>
                  ) : (
                    report.topProducts.map((p, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between text-[12px]"
                      >
                        <span className="text-zinc-800">
                          {idx + 1}. {locale === "km" ? p.productNameKm : p.productNameEn}
                        </span>
                        <span className="font-semibold text-zinc-900">
                          {p.qty} pcs · {formatUsd(p.revenueUsd)}
                        </span>
                      </div>
                    ))
                  )}
                </div>

                {/* Low Stock */}
                {report.lowStockVariants.length > 0 && (
                  <div className="space-y-2 rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
                    <h2 className="flex items-center gap-1.5 text-[13px] font-bold text-amber-900">
                      <AlertTriangle className="h-4 w-4" />
                      {t.lowStockAlert}
                    </h2>
                    {report.lowStockVariants.map((v, idx) => (
                      <div
                        key={idx}
                        className="flex justify-between text-[12px] text-amber-900"
                      >
                        <span>
                          {locale === "km" ? v.productNameKm : v.productNameEn} (
                          {v.colorCode}/{v.size})
                        </span>
                        <span className="font-bold">{v.stock} left</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ORDERS TAB */}
            {tab === "orders" && (
              <div className="space-y-3">
                <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
                  {["all", "pending", "confirmed", "delivering", "done", "cancelled"].map(
                    (st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setOrderFilter(st)}
                        className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold ${
                          orderFilter === st
                            ? "bg-zinc-900 text-white"
                            : "border border-[var(--line)] bg-white text-zinc-700"
                        }`}
                      >
                        {st === "all"
                          ? t.all
                          : t.status[st as OrderStatus]}
                      </button>
                    )
                  )}
                </div>

                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="space-y-2.5 rounded-2xl border border-[var(--line)] bg-white p-4 text-[12px]"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-mono text-[13px] font-bold text-zinc-900">
                          {order.order_code}
                        </p>
                        <p className="text-zinc-700">
                          {order.customer_name} · {order.phone}
                        </p>
                        <p className="text-[11px] text-[var(--muted)]">
                          {order.province} — {order.address}
                        </p>
                      </div>
                      <span className="font-bold text-zinc-900">
                        {formatUsd(Number(order.total_usd))}
                      </span>
                    </div>

                    <div className="border-t border-[var(--line)] pt-2 text-[11px] text-zinc-600">
                      {order.items
                        .map(
                          (i) =>
                            `${locale === "km" ? i.product_name_km : i.product_name_en} (${i.size}) ×${i.qty}`
                        )
                        .join(" · ")}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <span className="rounded-full bg-[#faf8f5] px-2.5 py-0.5 text-[10px] font-bold">
                        {order.payment_method} · {t.paymentStatus[order.payment_status]}
                      </span>
                      {order.receipt_signed_url && (
                        <a
                          href={order.receipt_signed_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold text-blue-700"
                        >
                          Receipt <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      {order.payment_method === "KHQR" &&
                        order.payment_status !== "paid" && (
                          <button
                            type="button"
                            onClick={() =>
                              handleOrderUpdate(order.id, { payment_status: "paid" })
                            }
                            className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-bold text-white"
                          >
                            Mark Paid
                          </button>
                        )}
                    </div>

                    <div className="flex flex-wrap gap-1.5 border-t border-[var(--line)] pt-2.5">
                      {(["confirmed", "delivering", "done", "cancelled"] as OrderStatus[]).map(
                        (st) => (
                          <button
                            key={st}
                            type="button"
                            disabled={order.status === st}
                            onClick={() => handleOrderUpdate(order.id, { status: st })}
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                              order.status === st
                                ? "bg-zinc-900 text-white"
                                : "border border-[var(--line)] bg-[#faf8f5] text-zinc-700"
                            }`}
                          >
                            {t.status[st]}
                          </button>
                        )
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* PRODUCTS TAB */}
            {tab === "products" && (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => setShowAddForm((v) => !v)}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-zinc-900 py-3 text-[13px] font-bold text-white"
                >
                  <Plus className="h-4 w-4" />
                  {t.addProduct}
                </button>

                {showAddForm && (
                  <form
                    onSubmit={handleCreateProduct}
                    className="space-y-2.5 rounded-2xl border border-[var(--line)] bg-white p-4 text-[12px]"
                  >
                    <input
                      required
                      placeholder="ឈ្មោះភាសាខ្មែរ (e.g. អាវយឺតថ្មី)"
                      value={newNameKm}
                      onChange={(e) => setNewNameKm(e.target.value)}
                      className="w-full rounded-xl border border-[var(--line)] bg-[#faf8f5] px-3 py-2"
                    />
                    <input
                      required
                      placeholder="English Name (e.g. Cotton Polo Tee)"
                      value={newNameEn}
                      onChange={(e) => setNewNameEn(e.target.value)}
                      className="w-full rounded-xl border border-[var(--line)] bg-[#faf8f5] px-3 py-2"
                    />
                    <input
                      required
                      placeholder="Slug (e.g. cotton-polo-tee)"
                      value={newSlug}
                      onChange={(e) => setNewSlug(e.target.value)}
                      className="w-full rounded-xl border border-[var(--line)] bg-[#faf8f5] px-3 py-2"
                    />
                    <select
                      value={newCategoryId}
                      onChange={(e) => setNewCategoryId(e.target.value)}
                      className="w-full rounded-xl border border-[var(--line)] bg-[#faf8f5] px-3 py-2"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name_km} / {c.name_en}
                        </option>
                      ))}
                    </select>
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        required
                        type="number"
                        step="0.01"
                        placeholder="Price $"
                        value={newPrice}
                        onChange={(e) => setNewPrice(e.target.value)}
                        className="rounded-xl border border-[var(--line)] bg-[#faf8f5] px-3 py-2"
                      />
                      <input
                        type="number"
                        step="0.01"
                        placeholder="Cost $"
                        value={newCost}
                        onChange={(e) => setNewCost(e.target.value)}
                        className="rounded-xl border border-[var(--line)] bg-[#faf8f5] px-3 py-2"
                      />
                      <input
                        required
                        type="number"
                        placeholder="Stock/size"
                        value={newStock}
                        onChange={(e) => setNewStock(e.target.value)}
                        className="rounded-xl border border-[var(--line)] bg-[#faf8f5] px-3 py-2"
                      />
                    </div>
                    <input
                      required
                      type="url"
                      placeholder="HTTPS Image URL"
                      value={newImageUrl}
                      onChange={(e) => setNewImageUrl(e.target.value)}
                      className="w-full rounded-xl border border-[var(--line)] bg-[#faf8f5] px-3 py-2"
                    />
                    <button
                      type="submit"
                      className="w-full rounded-xl bg-[var(--accent)] py-2.5 font-bold text-white"
                    >
                      Save Product
                    </button>
                  </form>
                )}

                {products.map((product) => {
                  const totalStock = product.variants.reduce((s, v) => s + v.stock, 0);
                  return (
                    <div
                      key={product.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--line)] bg-white p-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-semibold text-zinc-900">
                          {locale === "km" ? product.name_km : product.name_en}
                        </p>
                        <p className="text-[11px] text-[var(--muted)]">
                          {formatUsd(product.price_usd)} (Cost{" "}
                          {formatUsd(product.cost_price_usd ?? 0)}) · Stock {totalStock}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleProduct(product)}
                        className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold ${
                          product.is_active
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-zinc-100 text-zinc-500"
                        }`}
                      >
                        {product.is_active ? "Active" : "Hidden"}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
