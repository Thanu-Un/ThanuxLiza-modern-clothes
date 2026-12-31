import { NextResponse } from "next/server";
import { getCatalog } from "@/lib/store-data";

export async function GET() {
  try {
    const data = await getCatalog({ includeInactive: false, includeCost: false });
    return NextResponse.json(data);
  } catch (error) {
    console.error("GET /api/products error:", error);
    return NextResponse.json({ error: "Failed to load catalog" }, { status: 500 });
  }
}
