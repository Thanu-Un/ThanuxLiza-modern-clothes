import { getAdminTelegramIds, isDevBypassEnabled } from "@/lib/env";
import { verifyTelegramInitData, type VerifiedTelegramUser } from "@/lib/telegram";

export interface AuthResult {
  ok: true;
  user: VerifiedTelegramUser;
  isAdmin: boolean;
}

export interface AuthError {
  ok: false;
  status: number;
  error: string;
}

export function authenticateTelegramRequest(
  req: Request
): AuthResult | AuthError {
  const initData = req.headers.get("x-telegram-init-data") ?? "";
  const botToken = process.env.TELEGRAM_BOT_TOKEN ?? "";

  if (initData && botToken) {
    const verified = verifyTelegramInitData(initData, botToken);
    if (!verified) {
      return {
        ok: false,
        status: 401,
        error: "Invalid or expired Telegram authentication data.",
      };
    }

    const adminIds = getAdminTelegramIds();
    return {
      ok: true,
      user: verified,
      isAdmin: adminIds.includes(verified.id),
    };
  }

  // Strictly non-production fallback so the developer can preview in a desktop browser
  if (isDevBypassEnabled()) {
    const mockId = Number(process.env.DEV_MOCK_USER_ID ?? "999999001");
    const adminIds = getAdminTelegramIds();
    return {
      ok: true,
      user: {
        id: Number.isSafeInteger(mockId) ? mockId : 999999001,
        first_name: process.env.DEV_MOCK_USER_NAME ?? "Demo Owner",
        username: "demo_owner",
        auth_date: Math.floor(Date.now() / 1000),
      },
      // In local demo mode with no ADMIN_TELEGRAM_IDS set, grant admin so owner can test the dashboard
      isAdmin: adminIds.length === 0 ? true : adminIds.includes(mockId),
    };
  }

  return {
    ok: false,
    status: 401,
    error: "Please open this app inside Telegram to continue.",
  };
}

export function requireAdminRequest(req: Request): AuthResult | AuthError {
  const auth = authenticateTelegramRequest(req);
  if (!auth.ok) return auth;
  if (!auth.isAdmin) {
    return {
      ok: false,
      status: 403,
      error: "Forbidden: Admin access required.",
    };
  }
  return auth;
}
