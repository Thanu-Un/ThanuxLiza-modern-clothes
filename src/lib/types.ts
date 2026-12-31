export type Locale = "km" | "en";

export interface ProductColor {
  code: string;
  name_km: string;
  name_en: string;
  hex: string;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  size: string;
  color_code: string;
  sku: string | null;
  stock: number;
}

export interface Category {
  id: string;
  slug: string;
  name_km: string;
  name_en: string;
  sort_order: number;
  is_active: boolean;
}

export interface Product {
  id: string;
  category_id: string | null;
  slug: string;
  name_km: string;
  name_en: string;
  description_km: string;
  description_en: string;
  price_usd: number;
  cost_price_usd?: number;
  compare_at_price_usd: number | null;
  images: string[];
  colors: ProductColor[];
  is_featured: boolean;
  is_active: boolean;
  variants: ProductVariant[];
}

export interface ShopSettings {
  shop_name: string;
  tagline_km: string;
  tagline_en: string;
  khqr_image_url: string | null;
  khqr_account_name: string;
  khqr_account_number: string;
  khqr_bank_name: string;
  phnom_penh_delivery_usd: number;
  province_delivery_usd: number;
  free_delivery_threshold_usd: number;
}

export type PaymentMethod = "COD" | "KHQR";
export type PaymentStatus =
  | "unpaid"
  | "pending_verification"
  | "paid"
  | "refunded";
export type OrderStatus =
  | "pending"
  | "confirmed"
  | "delivering"
  | "done"
  | "cancelled";

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  variant_id: string | null;
  product_name_km: string;
  product_name_en: string;
  size: string;
  color_code: string;
  color_name: string;
  unit_price_usd: number;
  unit_cost_usd?: number;
  qty: number;
  line_total_usd: number;
}

export interface Order {
  id: string;
  order_code: string;
  telegram_user_id: number;
  telegram_username: string | null;
  customer_name: string;
  phone: string;
  province: string;
  address: string;
  note: string | null;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  receipt_path: string | null;
  receipt_signed_url?: string | null;
  subtotal_usd: number;
  delivery_fee_usd: number;
  total_usd: number;
  status: OrderStatus;
  stock_restored: boolean;
  created_at: string;
  updated_at: string;
  items: OrderItem[];
}

export interface CartItem {
  variantId: string;
  productId: string;
  slug: string;
  nameKm: string;
  nameEn: string;
  image: string;
  size: string;
  colorCode: string;
  colorNameKm: string;
  colorNameEn: string;
  priceUsd: number;
  maxStock: number;
  qty: number;
}

export interface DailyReportSummary {
  dateLabel: string;
  todayOrders: number;
  todayRevenueUsd: number;
  todayProfitUsd: number;
  codTotalUsd: number;
  khqrTotalUsd: number;
  pendingOrders: number;
  pendingVerificationCount: number;
  lowStockVariants: Array<{
    productNameKm: string;
    productNameEn: string;
    size: string;
    colorCode: string;
    stock: number;
  }>;
  topProducts: Array<{
    productNameKm: string;
    productNameEn: string;
    qty: number;
    revenueUsd: number;
  }>;
  totalOrdersAllTime: number;
  totalRevenueAllTime: number;
  totalProfitAllTime: number;
  isDemoMode: boolean;
}
