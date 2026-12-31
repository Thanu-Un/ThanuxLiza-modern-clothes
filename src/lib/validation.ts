import { z } from "zod";
import { PROVINCES } from "@/lib/i18n";

export const createOrderSchema = z.object({
  customer_name: z.string().trim().min(2).max(100),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s()]{7,20}$/, "Invalid phone number"),
  province: z.enum(PROVINCES),
  address: z.string().trim().min(5).max(300),
  note: z.string().trim().max(300).optional().nullable(),
  payment_method: z.enum(["COD", "KHQR"]),
  items: z
    .array(
      z.object({
        variant_id: z.string().min(1).max(120),
        qty: z.number().int().min(1).max(50),
      })
    )
    .min(1)
    .max(30),
});

export const updateOrderSchema = z.object({
  status: z
    .enum(["pending", "confirmed", "delivering", "done", "cancelled"])
    .optional(),
  payment_status: z
    .enum(["unpaid", "pending_verification", "paid", "refunded"])
    .optional(),
});

export const createProductSchema = z.object({
  category_id: z.string().min(1).nullable().optional(),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens"),
  name_km: z.string().trim().min(2).max(120),
  name_en: z.string().trim().min(2).max(120),
  description_km: z.string().trim().max(1000).default(""),
  description_en: z.string().trim().max(1000).default(""),
  price_usd: z.number().positive().max(10000),
  cost_price_usd: z.number().min(0).max(10000).default(0),
  compare_at_price_usd: z.number().positive().max(10000).nullable().optional(),
  images: z
    .array(z.string().url().refine((u) => u.startsWith("https://"), "Images must use HTTPS"))
    .min(1)
    .max(8),
  colors: z
    .array(
      z.object({
        code: z.string().trim().min(1).max(30).regex(/^[a-z0-9_-]+$/),
        name_km: z.string().trim().min(1).max(40),
        name_en: z.string().trim().min(1).max(40),
        hex: z.string().regex(/^#[0-9a-fA-F]{6}$/),
      })
    )
    .min(1)
    .max(10),
  variants: z
    .array(
      z.object({
        size: z.string().trim().min(1).max(12),
        color_code: z.string().trim().min(1).max(30),
        stock: z.number().int().min(0).max(10000),
      })
    )
    .min(1)
    .max(60),
  is_featured: z.boolean().default(false),
});

export const toggleProductActiveSchema = z.object({
  is_active: z.boolean(),
});

/**
 * Validates uploaded image binary signature (magic bytes), not just MIME type header.
 */
export function detectSafeImageType(
  bytes: Uint8Array
): { ext: "jpg" | "png" | "webp"; mime: string } | null {
  if (bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { ext: "jpg", mime: "image/jpeg" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { ext: "png", mime: "image/png" };
  }

  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { ext: "webp", mime: "image/webp" };
  }

  return null;
}

/**
 * Prevents CSV/Excel formula injection (DDE attacks) when exporting reports.
 */
export function safeCsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? "" : String(value);
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${neutralized.replaceAll('"', '""')}"`;
}
