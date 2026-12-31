import crypto from "crypto";
import { isSupabaseConfigured } from "@/lib/env";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import {
  DEMO_CATEGORIES,
  DEMO_INITIAL_ORDERS,
  DEMO_PRODUCTS,
  DEMO_SETTINGS,
} from "@/lib/demo-seed";
import type {
  Category,
  DailyReportSummary,
  Order,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Product,
  ProductColor,
  ProductVariant,
  ShopSettings,
} from "@/lib/types";

// In-memory store strictly for previewing before Supabase env vars are configured
interface DemoState {
  categories: Category[];
  products: Product[];
  orders: Order[];
  settings: ShopSettings;
  seq: number;
}

const globalForDemo = globalThis as unknown as { __txlDemo?: DemoState };
function getDemoState(): DemoState {
  if (!globalForDemo.__txlDemo) {
    globalForDemo.__txlDemo = {
      categories: structuredClone(DEMO_CATEGORIES),
      products: structuredClone(DEMO_PRODUCTS),
      orders: structuredClone(DEMO_INITIAL_ORDERS),
      settings: structuredClone(DEMO_SETTINGS),
      seq: 2,
    };
  }
  return globalForDemo.__txlDemo;
}

function getPhnomPenhDateKey(isoString: string): string {
  const date = new Date(isoString);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Phnom_Penh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function stripCostFromProduct(product: Product): Product {
  const { cost_price_usd: _ignored, ...rest } = product;
  return rest;
}

function stripCostFromOrder(order: Order): Order {
  return {
    ...order,
    items: order.items.map(({ unit_cost_usd: _ignored, ...rest }) => rest),
  };
}

export async function getCatalog(options?: {
  includeInactive?: boolean;
  includeCost?: boolean;
}): Promise<{
  categories: Category[];
  products: Product[];
  settings: ShopSettings;
  isDemoMode: boolean;
}> {
  if (!isSupabaseConfigured()) {
    const state = getDemoState();
    const products = state.products
      .filter((p) => (options?.includeInactive ? true : p.is_active))
      .map((p) => (options?.includeCost ? p : stripCostFromProduct(p)));
    return {
      categories: state.categories,
      products,
      settings: state.settings,
      isDemoMode: true,
    };
  }

  const sb = getSupabaseAdmin();

  const [catRes, prodRes, varRes, setRes] = await Promise.all([
    sb
      .from("categories")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
    options?.includeInactive
      ? sb.from("products").select("*").order("created_at", { ascending: false })
      : sb
          .from("products")
          .select("*")
          .eq("is_active", true)
          .order("is_featured", { ascending: false })
          .order("created_at", { ascending: false }),
    sb.from("product_variants").select("*").order("size", { ascending: true }),
    sb.from("shop_settings").select("*").eq("id", 1).maybeSingle(),
  ]);

  if (catRes.error) throw catRes.error;
  if (prodRes.error) throw prodRes.error;
  if (varRes.error) throw varRes.error;

  const variantsByProduct = new Map<string, ProductVariant[]>();
  for (const v of (varRes.data ?? []) as ProductVariant[]) {
    const list = variantsByProduct.get(v.product_id) ?? [];
    list.push(v);
    variantsByProduct.set(v.product_id, list);
  }

  const products: Product[] = (prodRes.data ?? []).map((p) => {
    const built: Product = {
      id: p.id,
      category_id: p.category_id,
      slug: p.slug,
      name_km: p.name_km,
      name_en: p.name_en,
      description_km: p.description_km ?? "",
      description_en: p.description_en ?? "",
      price_usd: Number(p.price_usd),
      cost_price_usd: Number(p.cost_price_usd ?? 0),
      compare_at_price_usd:
        p.compare_at_price_usd !== null ? Number(p.compare_at_price_usd) : null,
      images: Array.isArray(p.images) ? p.images : [],
      colors: (Array.isArray(p.colors) ? p.colors : []) as ProductColor[],
      is_featured: Boolean(p.is_featured),
      is_active: Boolean(p.is_active),
      variants: variantsByProduct.get(p.id) ?? [],
    };
    return options?.includeCost ? built : stripCostFromProduct(built);
  });

  const settings: ShopSettings = setRes.data
    ? {
        shop_name: setRes.data.shop_name,
        tagline_km: setRes.data.tagline_km,
        tagline_en: setRes.data.tagline_en,
        khqr_image_url: setRes.data.khqr_image_url,
        khqr_account_name: setRes.data.khqr_account_name,
        khqr_account_number: setRes.data.khqr_account_number,
        khqr_bank_name: setRes.data.khqr_bank_name,
        phnom_penh_delivery_usd: Number(setRes.data.phnom_penh_delivery_usd),
        province_delivery_usd: Number(setRes.data.province_delivery_usd),
        free_delivery_threshold_usd: Number(
          setRes.data.free_delivery_threshold_usd
        ),
      }
    : DEMO_SETTINGS;

  return {
    categories: (catRes.data ?? []) as Category[],
    products,
    settings,
    isDemoMode: false,
  };
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const { products } = await getCatalog({ includeInactive: false, includeCost: false });
  return products.find((p) => p.slug === slug) ?? null;
}

export interface CreateOrderInput {
  telegram_user_id: number;
  telegram_username?: string;
  customer_name: string;
  phone: string;
  province: string;
  address: string;
  note?: string | null;
  payment_method: PaymentMethod;
  items: Array<{ variant_id: string; qty: number }>;
}

export async function createOrder(input: CreateOrderInput): Promise<Order> {
  if (!isSupabaseConfigured()) {
    const state = getDemoState();
    let subtotal = 0;

    // Validate all items & stock before mutating
    const resolved = input.items.map((reqItem) => {
      for (const product of state.products) {
        if (!product.is_active) continue;
        const variant = product.variants.find((v) => v.id === reqItem.variant_id);
        if (variant) {
          if (variant.stock < reqItem.qty) {
            throw new Error(`INSUFFICIENT_STOCK:${product.name_en}`);
          }
          subtotal += product.price_usd * reqItem.qty;
          return { product, variant, qty: reqItem.qty };
        }
      }
      throw new Error("VARIANT_NOT_FOUND");
    });

    const deliveryFee =
      state.settings.free_delivery_threshold_usd > 0 &&
      subtotal >= state.settings.free_delivery_threshold_usd
        ? 0
        : input.province === "Phnom Penh"
          ? state.settings.phnom_penh_delivery_usd
          : state.settings.province_delivery_usd;

    const orderId = crypto.randomUUID();
    const datePart = getPhnomPenhDateKey(new Date().toISOString()).replaceAll("-", "");
    const orderCode = `TXL-${datePart}-${String(state.seq++).padStart(4, "0")}`;
    const now = new Date().toISOString();

    const items = resolved.map(({ product, variant, qty }) => {
      variant.stock -= qty;
      const colorObj = product.colors.find((c) => c.code === variant.color_code);
      return {
        id: crypto.randomUUID(),
        order_id: orderId,
        product_id: product.id,
        variant_id: variant.id,
        product_name_km: product.name_km,
        product_name_en: product.name_en,
        size: variant.size,
        color_code: variant.color_code,
        color_name: colorObj?.name_en ?? variant.color_code,
        unit_price_usd: product.price_usd,
        unit_cost_usd: product.cost_price_usd ?? 0,
        qty,
        line_total_usd: Number((product.price_usd * qty).toFixed(2)),
      };
    });

    const order: Order = {
      id: orderId,
      order_code: orderCode,
      telegram_user_id: input.telegram_user_id,
      telegram_username: input.telegram_username ?? null,
      customer_name: input.customer_name,
      phone: input.phone,
      province: input.province,
      address: input.address,
      note: input.note ?? null,
      payment_method: input.payment_method,
      payment_status: "unpaid",
      receipt_path: null,
      subtotal_usd: Number(subtotal.toFixed(2)),
      delivery_fee_usd: Number(deliveryFee.toFixed(2)),
      total_usd: Number((subtotal + deliveryFee).toFixed(2)),
      status: "pending",
      stock_restored: false,
      created_at: now,
      updated_at: now,
      items,
    };

    state.orders.unshift(order);
    return stripCostFromOrder(order);
  }

  const sb = getSupabaseAdmin();
  const { data, error } = await sb.rpc("create_order_atomic", {
    p_telegram_user_id: input.telegram_user_id,
    p_telegram_username: input.telegram_username ?? null,
    p_customer_name: input.customer_name,
    p_phone: input.phone,
    p_province: input.province,
    p_address: input.address,
    p_note: input.note ?? null,
    p_payment_method: input.payment_method,
    p_items: input.items,
  });

  if (error) throw new Error(error.message);
  return stripCostFromOrder(data as Order);
}

export async function getOrdersForUser(telegramUserId: number): Promise<Order[]> {
  if (!isSupabaseConfigured()) {
    const state = getDemoState();
    return state.orders
      .filter((o) => o.telegram_user_id === telegramUserId)
      .map(stripCostFromOrder);
  }

  const sb = getSupabaseAdmin();
  const { data, error } = await sb
    .from("orders")
    .select("*, items:order_items(*)")
    .eq("telegram_user_id", telegramUserId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) throw error;
  return (data ?? []).map((o) => stripCostFromOrder(o as Order));
}

export async function attachOrderReceipt(
  orderId: string,
  telegramUserId: number,
  bytes: Uint8Array,
  ext: "jpg" | "png" | "webp",
  mime: string
): Promise<Order> {
  const filename = `${orderId}/${crypto.randomUUID()}.${ext}`;

  if (!isSupabaseConfigured()) {
    const state = getDemoState();
    const order = state.orders.find(
      (o) => o.id === orderId && o.telegram_user_id === telegramUserId
    );
    if (!order) throw new Error("ORDER_NOT_FOUND");
    order.receipt_path = `demo://${filename}`;
    order.payment_status = "pending_verification";
    order.updated_at = new Date().toISOString();
    return stripCostFromOrder(order);
  }

  const sb = getSupabaseAdmin();
  const { data: existing, error: fetchErr } = await sb
    .from("orders")
    .select("id, telegram_user_id, payment_method")
    .eq("id", orderId)
    .maybeSingle();

  if (fetchErr) throw fetchErr;
  if (!existing || Number(existing.telegram_user_id) !== telegramUserId) {
    throw new Error("ORDER_NOT_FOUND");
  }

  const { error: uploadErr } = await sb.storage
    .from("receipts")
    .upload(filename, bytes, { contentType: mime, upsert: false });

  if (uploadErr) throw uploadErr;

  const { data: updated, error: updateErr } = await sb
    .from("orders")
    .update({
      receipt_path: filename,
      payment_status: "pending_verification",
    })
    .eq("id", orderId)
    .select("*, items:order_items(*)")
    .single();

  if (updateErr) throw updateErr;
  return stripCostFromOrder(updated as Order);
}

export async function getAdminOrders(statusFilter?: string): Promise<Order[]> {
  if (!isSupabaseConfigured()) {
    const state = getDemoState();
    return state.orders.filter((o) =>
      statusFilter && statusFilter !== "all" ? o.status === statusFilter : true
    );
  }

  const sb = getSupabaseAdmin();
  let query = sb
    .from("orders")
    .select("*, items:order_items(*)")
    .order("created_at", { ascending: false })
    .limit(200);

  if (statusFilter && statusFilter !== "all") {
    query = query.eq("status", statusFilter);
  }

  const { data, error } = await query;
  if (error) throw error;

  const orders = (data ?? []) as Order[];
  // Generate short-lived signed URLs for private receipt images
  for (const order of orders) {
    if (order.receipt_path && !order.receipt_path.startsWith("demo://")) {
      const { data: signed } = await sb.storage
        .from("receipts")
        .createSignedUrl(order.receipt_path, 60 * 15);
      order.receipt_signed_url = signed?.signedUrl ?? null;
    }
  }

  return orders;
}

export async function logAudit(
  actorTelegramId: number,
  action: string,
  entityType: string,
  entityId: string,
  details: Record<string, unknown>
): Promise<void> {
  if (!isSupabaseConfigured()) return;
  const sb = getSupabaseAdmin();
  await sb.from("audit_logs").insert({
    actor_telegram_id: actorTelegramId,
    action,
    entity_type: entityType,
    entity_id: entityId,
    details,
  });
}

export async function updateAdminOrder(
  orderId: string,
  actorTelegramId: number,
  patch: { status?: OrderStatus; payment_status?: PaymentStatus }
): Promise<Order> {
  if (!isSupabaseConfigured()) {
    const state = getDemoState();
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) throw new Error("ORDER_NOT_FOUND");

    if (patch.status === "cancelled" && !order.stock_restored) {
      for (const item of order.items) {
        if (!item.variant_id) continue;
        for (const p of state.products) {
          const v = p.variants.find((vr) => vr.id === item.variant_id);
          if (v) v.stock += item.qty;
        }
      }
      order.stock_restored = true;
    }

    if (patch.status) order.status = patch.status;
    if (patch.payment_status) order.payment_status = patch.payment_status;
    order.updated_at = new Date().toISOString();
    return order;
  }

  const sb = getSupabaseAdmin();

  if (patch.status === "cancelled") {
    await sb.rpc("restore_order_stock", { p_order_id: orderId });
  }

  const { data, error } = await sb
    .from("orders")
    .update(patch)
    .eq("id", orderId)
    .select("*, items:order_items(*)")
    .single();

  if (error) throw error;

  await logAudit(actorTelegramId, "UPDATE_ORDER", "order", orderId, patch);
  return data as Order;
}

export async function createAdminProduct(
  actorTelegramId: number,
  payload: {
    category_id?: string | null;
    slug: string;
    name_km: string;
    name_en: string;
    description_km: string;
    description_en: string;
    price_usd: number;
    cost_price_usd: number;
    compare_at_price_usd?: number | null;
    images: string[];
    colors: ProductColor[];
    variants: Array<{ size: string; color_code: string; stock: number }>;
    is_featured: boolean;
  }
): Promise<Product> {
  if (!isSupabaseConfigured()) {
    const state = getDemoState();
    const id = crypto.randomUUID();
    const product: Product = {
      id,
      category_id: payload.category_id ?? null,
      slug: payload.slug,
      name_km: payload.name_km,
      name_en: payload.name_en,
      description_km: payload.description_km,
      description_en: payload.description_en,
      price_usd: payload.price_usd,
      cost_price_usd: payload.cost_price_usd,
      compare_at_price_usd: payload.compare_at_price_usd ?? null,
      images: payload.images,
      colors: payload.colors,
      is_featured: payload.is_featured,
      is_active: true,
      variants: payload.variants.map((v) => ({
        id: crypto.randomUUID(),
        product_id: id,
        size: v.size,
        color_code: v.color_code,
        sku: null,
        stock: v.stock,
      })),
    };
    state.products.unshift(product);
    return product;
  }

  const sb = getSupabaseAdmin();
  const { data: prod, error: prodErr } = await sb
    .from("products")
    .insert({
      category_id: payload.category_id ?? null,
      slug: payload.slug,
      name_km: payload.name_km,
      name_en: payload.name_en,
      description_km: payload.description_km,
      description_en: payload.description_en,
      price_usd: payload.price_usd,
      cost_price_usd: payload.cost_price_usd,
      compare_at_price_usd: payload.compare_at_price_usd ?? null,
      images: payload.images,
      colors: payload.colors,
      is_featured: payload.is_featured,
      is_active: true,
    })
    .select("*")
    .single();

  if (prodErr) throw prodErr;

  const { data: variants, error: varErr } = await sb
    .from("product_variants")
    .insert(
      payload.variants.map((v) => ({
        product_id: prod.id,
        size: v.size,
        color_code: v.color_code,
        stock: v.stock,
      }))
    )
    .select("*");

  if (varErr) throw varErr;

  await logAudit(actorTelegramId, "CREATE_PRODUCT", "product", prod.id, {
    slug: payload.slug,
    price_usd: payload.price_usd,
  });

  return {
    ...(prod as Omit<Product, "variants">),
    price_usd: Number(prod.price_usd),
    cost_price_usd: Number(prod.cost_price_usd ?? 0),
    compare_at_price_usd:
      prod.compare_at_price_usd !== null ? Number(prod.compare_at_price_usd) : null,
    variants: (variants ?? []) as ProductVariant[],
  };
}

export async function toggleProductActive(
  productId: string,
  actorTelegramId: number,
  isActive: boolean
): Promise<void> {
  if (!isSupabaseConfigured()) {
    const state = getDemoState();
    const product = state.products.find((p) => p.id === productId);
    if (!product) throw new Error("PRODUCT_NOT_FOUND");
    product.is_active = isActive;
    return;
  }

  const sb = getSupabaseAdmin();
  const { error } = await sb
    .from("products")
    .update({ is_active: isActive })
    .eq("id", productId);

  if (error) throw error;
  await logAudit(actorTelegramId, "TOGGLE_PRODUCT", "product", productId, {
    is_active: isActive,
  });
}

export async function getDailyReportSummary(): Promise<DailyReportSummary> {
  const [orders, catalog] = await Promise.all([
    getAdminOrders("all"),
    getCatalog({ includeInactive: true, includeCost: true }),
  ]);

  const todayKey = getPhnomPenhDateKey(new Date().toISOString());

  let todayOrders = 0;
  let todayRevenueUsd = 0;
  let todayProfitUsd = 0;
  let codTotalUsd = 0;
  let khqrTotalUsd = 0;
  let pendingOrders = 0;
  let pendingVerificationCount = 0;
  let totalOrdersAllTime = 0;
  let totalRevenueAllTime = 0;
  let totalProfitAllTime = 0;

  const productAgg = new Map<
    string,
    { productNameKm: string; productNameEn: string; qty: number; revenueUsd: number }
  >();

  for (const order of orders) {
    if (order.status === "pending" || order.status === "confirmed") {
      pendingOrders++;
    }
    if (order.payment_status === "pending_verification") {
      pendingVerificationCount++;
    }

    if (order.status === "cancelled") continue;

    totalOrdersAllTime++;
    const orderTotal = Number(order.total_usd);
    const orderCost = order.items.reduce(
      (sum, item) => sum + Number(item.unit_cost_usd ?? 0) * item.qty,
      0
    );
    const orderProfit = Number(order.subtotal_usd) - orderCost;

    totalRevenueAllTime += orderTotal;
    totalProfitAllTime += orderProfit;

    if (getPhnomPenhDateKey(order.created_at) === todayKey) {
      todayOrders++;
      todayRevenueUsd += orderTotal;
      todayProfitUsd += orderProfit;
      if (order.payment_method === "COD") codTotalUsd += orderTotal;
      if (order.payment_method === "KHQR") khqrTotalUsd += orderTotal;
    }

    for (const item of order.items) {
      const key = item.product_id ?? item.product_name_en;
      const existing = productAgg.get(key) ?? {
        productNameKm: item.product_name_km,
        productNameEn: item.product_name_en,
        qty: 0,
        revenueUsd: 0,
      };
      existing.qty += item.qty;
      existing.revenueUsd += Number(item.line_total_usd);
      productAgg.set(key, existing);
    }
  }

  const lowStockVariants = catalog.products
    .filter((p) => p.is_active)
    .flatMap((p) =>
      p.variants
        .filter((v) => v.stock <= 5)
        .map((v) => ({
          productNameKm: p.name_km,
          productNameEn: p.name_en,
          size: v.size,
          colorCode: v.color_code,
          stock: v.stock,
        }))
    )
    .sort((a, b) => a.stock - b.stock)
    .slice(0, 10);

  const topProducts = Array.from(productAgg.values())
    .sort((a, b) => b.revenueUsd - a.revenueUsd)
    .slice(0, 5);

  return {
    dateLabel: todayKey,
    todayOrders,
    todayRevenueUsd: Number(todayRevenueUsd.toFixed(2)),
    todayProfitUsd: Number(todayProfitUsd.toFixed(2)),
    codTotalUsd: Number(codTotalUsd.toFixed(2)),
    khqrTotalUsd: Number(khqrTotalUsd.toFixed(2)),
    pendingOrders,
    pendingVerificationCount,
    lowStockVariants,
    topProducts,
    totalOrdersAllTime,
    totalRevenueAllTime: Number(totalRevenueAllTime.toFixed(2)),
    totalProfitAllTime: Number(totalProfitAllTime.toFixed(2)),
    isDemoMode: catalog.isDemoMode,
  };
}
