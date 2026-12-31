import { NextResponse } from "next/server";
import { requireAdminRequest } from "@/lib/auth";
import { getDailyReportSummary } from "@/lib/store-data";

export async function GET(req: Request) {
  const auth = requireAdminRequest(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const report = await getDailyReportSummary();
    return NextResponse.json({ report });
  } catch (error) {
    console.error("GET /api/admin/overview error:", error);
    return NextResponse.json({ error: "Failed to load report" }, { status: 500 });
  }
}
