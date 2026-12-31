import { NextResponse } from "next/server";
import { getAdminTelegramIds } from "@/lib/env";
import { getDailyReportSummary } from "@/lib/store-data";
import {
  formatDailyReportTelegramMessage,
  sendTelegramMessage,
  verifySecretHeader,
} from "@/lib/telegram";

interface TelegramUpdate {
  message?: {
    chat: { id: number };
    from?: { id: number; first_name?: string };
    text?: string;
  };
}

export async function POST(req: Request) {
  // Always verify Telegram webhook secret token header
  const providedSecret = req.headers.get("x-telegram-bot-api-secret-token");
  if (!verifySecretHeader(providedSecret, process.env.TELEGRAM_WEBHOOK_SECRET)) {
    return NextResponse.json({ error: "Unauthorized webhook" }, { status: 401 });
  }

  let update: TelegramUpdate;
  try {
    update = (await req.json()) as TelegramUpdate;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const msg = update.message;
  if (!msg?.text) return NextResponse.json({ ok: true });

  const command = msg.text.trim().split(" ")[0]?.toLowerCase() ?? "";
  const chatId = msg.chat.id;
  const senderId = msg.from?.id ?? 0;
  const adminIds = getAdminTelegramIds();
  const isAdmin = adminIds.includes(senderId);

  if (command === "/start") {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL;
    await sendTelegramMessage(
      chatId,
      `សួស្តី! សូមស្វាគមន៍មកកាន់ <b>ThanuXLiza Modern Clothes</b> 👗\nចុចប៊ូតុងខាងក្រោមដើម្បីបើកហាងសម្លៀកបំពាក់របស់យើង។`,
      appUrl?.startsWith("https://")
        ? {
            replyMarkup: {
              inline_keyboard: [
                [
                  {
                    text: "🛍️ បើកហាង (Open Shop)",
                    web_app: { url: appUrl },
                  },
                ],
              ],
            },
          }
        : undefined
    );
  } else if (command === "/myid") {
    await sendTelegramMessage(
      chatId,
      `🆔 Telegram User ID របស់អ្នក: <code>${senderId}</code>\nChat ID: <code>${chatId}</code>`
    );
  } else if (command === "/today" || command === "/report") {
    if (!isAdmin) {
      await sendTelegramMessage(chatId, "⛔ Command នេះសម្រាប់តែម្ចាស់ហាងប៉ុណ្ណោះ។");
    } else {
      const report = await getDailyReportSummary();
      await sendTelegramMessage(chatId, formatDailyReportTelegramMessage(report));
    }
  }

  return NextResponse.json({ ok: true });
}
