import { NextResponse } from "next/server";
import { authenticateTelegramRequest } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { createOrder } from "@/lib/store-data";
import {
  formatNewOrderTelegramMessage,
  sendTelegramMessage,
} from "@/lib/telegram";
import { createOrderSchema } from "@/lib/validation";

export async function POST(req: Request) {
  const auth = authenticateTelegramRequest(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const limit = checkRateLimit(`order:${auth.user.id}`, 8, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many order attempts. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const order = await createOrder({
      telegram_user_id: auth.user.id,
      telegram_username: auth.user.username,
      ...parsed.data,
    });

    // Notify admin group & customer asynchronously (never fail order if Telegram API is slow)
    const adminChatId = process.env.ADMIN_TELEGRAM_CHAT_ID;
    const orderMsg = formatNewOrderTelegramMessage(order);
    await Promise.allSettled([
      adminChatId ? sendTelegramMessage(adminChatId, orderMsg) : Promise.resolve(false),
      sendTelegramMessage(
        auth.user.id,
        `✅ <b>ការកុម្ម៉ង់ជោគជ័យ (${order.order_code})</b>\n` +
          `សរុប: <b>$${Number(order.total_usd).toFixed(2)}</b> (${order.payment_method})\n` +
          (order.payment_method === "KHQR"
            ? `សូមបង្ហោះរូបវិក្កយបត្របង់ប្រាក់នៅក្នុង App ដើម្បីឱ្យហាងផ្ទៀងផ្ទាត់។`
            : `ហាងនឹងទាក់ទងទៅអ្នកឆាប់ៗនេះ។`)
      ),
    ]);

    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "ORDER_FAILED";
    if (message.startsWith("INSUFFICIENT_STOCK:")) {
      return NextResponse.json(
        { error: `Out of stock: ${message.split(":")[1] ?? "item"}` },
        { status: 409 }
      );
    }
    if (message === "VARIANT_NOT_FOUND" || message === "PRODUCT_UNAVAILABLE") {
      return NextResponse.json(
        { error: "One or more selected items are no longer available." },
        { status: 400 }
      );
    }
    console.error("POST /api/orders error:", error);
    return NextResponse.json({ error: "Failed to create order" }, { status: 500 });
  }
}
