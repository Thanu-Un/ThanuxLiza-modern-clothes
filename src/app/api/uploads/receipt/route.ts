import { NextResponse } from "next/server";
import { authenticateTelegramRequest } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { attachOrderReceipt } from "@/lib/store-data";
import { escapeHtml, sendTelegramMessage } from "@/lib/telegram";
import { detectSafeImageType } from "@/lib/validation";

const MAX_BYTES = 5 * 1024 * 1024; // 5MB

export async function POST(req: Request) {
  const auth = authenticateTelegramRequest(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const limit = checkRateLimit(`receipt:${auth.user.id}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Too many uploads. Try again shortly." }, { status: 429 });
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid multipart form data" }, { status: 400 });
  }

  const orderId = String(formData.get("orderId") ?? "").trim();
  const file = formData.get("file");

  if (!orderId || !(file instanceof File)) {
    return NextResponse.json({ error: "orderId and receipt image are required" }, { status: 400 });
  }

  if (file.size <= 0 || file.size > MAX_BYTES) {
    return NextResponse.json({ error: "File size must be between 1B and 5MB" }, { status: 400 });
  }

  const buffer = new Uint8Array(await file.arrayBuffer());
  const detected = detectSafeImageType(buffer);
  if (!detected) {
    return NextResponse.json(
      { error: "Only valid JPG, PNG, or WebP images are allowed." },
      { status: 400 }
    );
  }

  try {
    const order = await attachOrderReceipt(
      orderId,
      auth.user.id,
      buffer,
      detected.ext,
      detected.mime
    );

    const adminChatId = process.env.ADMIN_TELEGRAM_CHAT_ID;
    if (adminChatId) {
      await sendTelegramMessage(
        adminChatId,
        `🧾 <b>Receipt KHQR ថ្មី!</b>\nOrder: <b>${escapeHtml(order.order_code)}</b>\nទឹកប្រាក់: <b>$${Number(order.total_usd).toFixed(2)}</b>\nសូមចូល Admin Dashboard ដើម្បីផ្ទៀងផ្ទាត់។`
      );
    }

    return NextResponse.json({ order });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "";
    if (msg === "ORDER_NOT_FOUND") {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    console.error("POST /api/uploads/receipt error:", error);
    return NextResponse.json({ error: "Failed to upload receipt" }, { status: 500 });
  }
}
