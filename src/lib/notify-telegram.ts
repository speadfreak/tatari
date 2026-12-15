/**
 * Telegram channel adapter — one of the notification paths for Quick Job
 * alerts and confirmations. HONEST BY DESIGN: without TELEGRAM_BOT_TOKEN
 * configured, deliveries are marked NO_CHANNEL (visible in the admin
 * queue), never "sent". Setup steps live in docs/DEPLOYMENT.md.
 */

export type TelegramSendResult = "SENT" | "FAILED" | "NO_CHANNEL";

export function telegramConfigured(): boolean {
  return Boolean(process.env.TELEGRAM_BOT_TOKEN);
}

export async function sendTelegram(chatId: string | null | undefined, text: string): Promise<TelegramSendResult> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return "NO_CHANNEL";
  if (!chatId) return "NO_CHANNEL";
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML", disable_web_page_preview: true }),
      signal: AbortSignal.timeout(8000),
    });
    return res.ok ? "SENT" : "FAILED";
  } catch {
    return "FAILED";
  }
}

/**
 * Deep link helpers for the Quick Jobs bot flow (Phase 3). Buttons open
 * the web app — no duplicated business logic inside Telegram.
 */
export function telegramDeepLink(path: string): string {
  const base = process.env.APP_URL ?? "http://localhost:3000";
  return `${base}${path}?utm_source=telegram`;
}
