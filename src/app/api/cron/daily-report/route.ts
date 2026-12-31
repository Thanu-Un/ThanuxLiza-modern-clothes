import { NextResponse } from "next/server";
import { getDailyReportSummary } from "@/lib/store-data";
import {
  formatDailyReportTelegramMessage,
  sendTelegramMessage,
  verifySecretHeader,
} from "@/lib/telegram";

export async function GET(req: Request) {
  const expected = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");
  if (!expected || !verifySecretHeader(authHeader, `Bearer ${expected}`)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const adminChatId = process.env.ADMIN_TELEGRAM_CHAT_ID;
  if (!adminChatId) {
    return NextResponse.json({ error: "ADMIN_TELEGRAM_CHAT_ID not configured" }, { status: 500 });
  }

  try {
    const report = await getDailyReportSummary();
    await sendTelegramMessage(adminChatId, formatDailyReportTelegramMessage(report));
    return NextResponse.json({ ok: true, date: report.dateLabel });
  } catch (error) {
    console.error("GET /api/cron/daily-report error:", error);
    return NextResponse.json({ error: "Failed to send daily report" }, { status: 500 });
  }
}
