import { NextResponse } from "next/server";
import { requireAdminRequest } from "@/lib/auth";
import { getAdminOrders } from "@/lib/store-data";

export async function GET(req: Request) {
  const auth = requireAdminRequest(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const url = new URL(req.url);
    const status = url.searchParams.get("status") ?? "all";
    const orders = await getAdminOrders(status);
    return NextResponse.json({ orders });
  } catch (error) {
    console.error("GET /api/admin/orders error:", error);
    return NextResponse.json({ error: "Failed to load orders" }, { status: 500 });
  }
}
