import crypto from "crypto";
import type { DailyReportSummary, Order } from "@/lib/types";

export interface VerifiedTelegramUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code?: string;
  auth_date: number;
}

/**
 * Verifies Telegram Mini App `initData` using official HMAC-SHA256 specification:
 *   secret_key = HMAC_SHA256(key="WebAppData", message=bot_token)
 *   computed   = HMAC_SHA256(key=secret_key, message=data_check_string)
 * Uses constant-time comparison and checks auth_date freshness to block replay attacks.
 */
export function verifyTelegramInitData(
  initData: string,
  botToken: string,
  maxAgeSeconds = 60 * 60 * 24 // 24 hours
): VerifiedTelegramUser | null {
  try {
    if (!initData || !botToken) return null;

    const params = new URLSearchParams(initData);
    const hash = params.get("hash");
    if (!hash || !/^[0-9a-f]{64}$/i.test(hash)) return null;

    params.delete("hash");
    const pairs: string[] = [];
    for (const [key, value] of params.entries()) {
      pairs.push(`${key}=${value}`);
    }
    pairs.sort();
    const dataCheckString = pairs.join("\n");

    const secretKey = crypto
      .createHmac("sha256", "WebAppData")
      .update(botToken)
      .digest();

    const computedHash = crypto
      .createHmac("sha256", secretKey)
      .update(dataCheckString)
      .digest("hex");

    const a = Buffer.from(computedHash, "hex");
    const b = Buffer.from(hash, "hex");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }

    const authDate = Number(params.get("auth_date"));
    if (!Number.isFinite(authDate) || authDate <= 0) return null;

    const nowSec = Math.floor(Date.now() / 1000);
    if (nowSec - authDate > maxAgeSeconds || authDate - nowSec > 300) {
      return null;
    }

    const userRaw = params.get("user");
    if (!userRaw) return null;
    const userObj = JSON.parse(userRaw) as {
      id?: unknown;
      first_name?: unknown;
      last_name?: unknown;
      username?: unknown;
      language_code?: unknown;
    };

    if (typeof userObj.id !== "number" || !Number.isSafeInteger(userObj.id)) {
      return null;
    }
    if (typeof userObj.first_name !== "string") {
      return null;
    }

    return {
      id: userObj.id,
      first_name: userObj.first_name,
      last_name: typeof userObj.last_name === "string" ? userObj.last_name : undefined,
      username: typeof userObj.username === "string" ? userObj.username : undefined,
      language_code:
        typeof userObj.language_code === "string" ? userObj.language_code : undefined,
      auth_date: authDate,
    };
  } catch {
    return null;
  }
}

export function verifySecretHeader(
  provided: string | null,
  expected: string | undefined
): boolean {
  if (!provided || !expected) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function sendTelegramMessage(
  chatId: number | string,
  text: string,
  options?: {
    replyMarkup?: Record<string, unknown>;
    parseMode?: "HTML" | "MarkdownV2";
  }
): Promise<boolean> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token || !chatId) return false;

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: options?.parseMode ?? "HTML",
        reply_markup: options?.replyMarkup,
        disable_web_page_preview: true,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

export function formatNewOrderTelegramMessage(order: Order): string {
  const itemsText = order.items
    .map(
      (item) =>
        `• ${escapeHtml(item.product_name_en)} (${escapeHtml(item.color_name)} / ${escapeHtml(item.size)}) × ${item.qty} = $${Number(item.line_total_usd).toFixed(2)}`
    )
    .join("\n");

  const lines = [
    `<b>🛍️ Order ថ្មី! ${escapeHtml(order.order_code)}</b>`,
    ``,
    `👤 អតិថិជន: ${escapeHtml(order.customer_name)}${order.telegram_username ? ` (@${escapeHtml(order.telegram_username)})` : ""}`,
    `📞 ទូរសព្ទ: ${escapeHtml(order.phone)}`,
    `📍 ទីតាំង: ${escapeHtml(order.province)} — ${escapeHtml(order.address)}`,
    order.note ? `📝 ចំណាំ: ${escapeHtml(order.note)}` : null,
    ``,
    `<b>ទំនិញ:</b>`,
    itemsText,
    ``,
    `💵 ទឹកប្រាក់ទំនិញ: $${Number(order.subtotal_usd).toFixed(2)}`,
    `🚚 ថ្លៃដឹក: $${Number(order.delivery_fee_usd).toFixed(2)}`,
    `<b>💰 សរុប: $${Number(order.total_usd).toFixed(2)}</b>`,
    `💳 ការទូទាត់: <b>${escapeHtml(order.payment_method)}</b> (${escapeHtml(order.payment_status)})`,
  ].filter((l) => l !== null);

  return lines.join("\n");
}

export function formatDailyReportTelegramMessage(
  report: DailyReportSummary
): string {
  const topLines =
    report.topProducts.length > 0
      ? report.topProducts
          .slice(0, 5)
          .map(
            (p, idx) =>
              `${idx + 1}. ${escapeHtml(p.productNameKm)} — ${p.qty} pcs ($${p.revenueUsd.toFixed(2)})`
          )
          .join("\n")
      : "• មិនទាន់មានទំនិញលក់ទេ";

  return [
    `<b>📊 របាយការណ៍លក់ប្រចាំថ្ងៃ (${escapeHtml(report.dateLabel)})</b>`,
    `ThanuXLiza Modern Clothes`,
    ``,
    `• Order ថ្ងៃនេះ: <b>${report.todayOrders}</b>`,
    `• ចំណូលសរុប: <b>$${report.todayRevenueUsd.toFixed(2)}</b>`,
    `• ចំណេញប៉ាន់ស្មាន: <b>$${report.todayProfitUsd.toFixed(2)}</b>`,
    `• KHQR: $${report.khqrTotalUsd.toFixed(2)} | COD: $${report.codTotalUsd.toFixed(2)}`,
    `• Order កំពុងរង់ចាំ: ${report.pendingOrders}`,
    `• រង់ចាំពិនិត្យ KHQR: ${report.pendingVerificationCount}`,
    ``,
    `<b>🔥 ទំនិញលក់ដាច់:</b>`,
    topLines,
    report.lowStockVariants.length > 0
      ? `\n<b>⚠️ ស្តុកជិតអស់:</b> ${report.lowStockVariants.length} variants`
      : "",
  ]
    .filter(Boolean)
    .join("\n");
}
