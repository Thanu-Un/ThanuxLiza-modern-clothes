import { NextResponse } from "next/server";
import { requireAdminRequest } from "@/lib/auth";
import { getAdminOrders } from "@/lib/store-data";
import { safeCsvCell } from "@/lib/validation";

export async function GET(req: Request) {
  const auth = requireAdminRequest(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const orders = await getAdminOrders("all");
    const headers = [
      "Order Code",
      "Date",
      "Customer",
      "Phone",
      "Province",
      "Address",
      "Items",
      "Payment Method",
      "Payment Status",
      "Order Status",
      "Subtotal USD",
      "Delivery USD",
      "Total USD",
      "Est. Profit USD",
    ];

    const rows = orders.map((order) => {
      const itemsText = order.items
        .map((i) => `${i.product_name_en} (${i.color_name}/${i.size}) x${i.qty}`)
        .join("; ");
      const totalCost = order.items.reduce(
        (sum, i) => sum + Number(i.unit_cost_usd ?? 0) * i.qty,
        0
      );
      const profit =
        order.status === "cancelled" ? 0 : Number(order.subtotal_usd) - totalCost;

      return [
        order.order_code,
        order.created_at,
        order.customer_name,
        order.phone,
        order.province,
        order.address,
        itemsText,
        order.payment_method,
        order.payment_status,
        order.status,
        Number(order.subtotal_usd).toFixed(2),
        Number(order.delivery_fee_usd).toFixed(2),
        Number(order.total_usd).toFixed(2),
        profit.toFixed(2),
      ]
        .map(safeCsvCell)
        .join(",");
    });

    // UTF-8 BOM ensures Khmer characters display correctly in Microsoft Excel
    const csv = "\uFEFF" + [headers.map(safeCsvCell).join(","), ...rows].join("\r\n");

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="thanuxliza-orders-${new Date().toISOString().slice(0, 10)}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("GET /api/admin/export error:", error);
    return NextResponse.json({ error: "Failed to export CSV" }, { status: 500 });
  }
}
