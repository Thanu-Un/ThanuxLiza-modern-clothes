import { NextResponse } from "next/server";
import { requireAdminRequest } from "@/lib/auth";
import { updateAdminOrder } from "@/lib/store-data";
import { escapeHtml, sendTelegramMessage } from "@/lib/telegram";
import { updateOrderSchema } from "@/lib/validation";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireAdminRequest(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = updateOrderSchema.safeParse(body);
  if (!parsed.success || (!parsed.data.status && !parsed.data.payment_status)) {
    return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
  }

  try {
    const { id } = await context.params;
    const order = await updateAdminOrder(id, auth.user.id, parsed.data);

    // Notify customer when order status changes
    if (parsed.data.status) {
      const statusLabels: Record<string, string> = {
        confirmed: "ហាងបានទទួលការកុម្ម៉ង់ហើយ ✅",
        delivering: "ទំនិញកំពុងដឹកជញ្ជូន 🚚",
        done: "ការកុម្ម៉ង់រួចរាល់! អរគុណ 🙏",
        cancelled: "ការកុម្ម៉ង់ត្រូវបានលុបចោល ❌",
      };
      const label = statusLabels[parsed.data.status];
      if (label) {
        await sendTelegramMessage(
          order.telegram_user_id,
          `<b>${escapeHtml(order.order_code)}</b>\n${label}`
        );
      }
    }

    return NextResponse.json({ order });
  } catch (error) {
    console.error("PATCH /api/admin/orders/[id] error:", error);
    return NextResponse.json({ error: "Failed to update order" }, { status: 500 });
  }
}
