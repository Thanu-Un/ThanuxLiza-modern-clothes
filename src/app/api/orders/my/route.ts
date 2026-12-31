import { NextResponse } from "next/server";
import { authenticateTelegramRequest } from "@/lib/auth";
import { getOrdersForUser } from "@/lib/store-data";

export async function GET(req: Request) {
  const auth = authenticateTelegramRequest(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const orders = await getOrdersForUser(auth.user.id);
    return NextResponse.json({ orders, isAdmin: auth.isAdmin });
  } catch (error) {
    console.error("GET /api/orders/my error:", error);
    return NextResponse.json({ error: "Failed to load orders" }, { status: 500 });
  }
}
