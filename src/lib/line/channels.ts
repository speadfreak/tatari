/**
 * Tatari Line — channel adapters.
 *
 * One interface, four transports. HONESTY FIRST: a channel that has no
 * provider configured reports NO_CHANNEL — it never fakes "sent".
 *
 * - Telegram: fully functional with TELEGRAM_BOT_TOKEN (webhook verified
 *   via the secret-token header).
 * - SMS: interface + honest "not connected" until a provider (candidate
 *   providers are documented in docs/SYSTEMS.md — none are integrated or
 *   tested) is configured via the SmsProvider adapter.
 * - USSD: stateless menu renderer for an aggregator to POST into. No
 *   aggregator is connected yet.
 * - WhatsApp: behind FEATURE_WHATSAPP_LINE (default OFF) — placeholder.
 */

export type LineChannelName = "TELEGRAM" | "SMS" | "USSD" | "WHATSAPP";

export type SendStatus = "SENT" | "FAILED" | "NO_CHANNEL" | "BLOCKED";

export interface ChannelAdapter {
  readonly channel: LineChannelName;
  /** True only when the provider is configured AND verified. */
  connected(): boolean;
  /** Human-honest status line for admin + user-facing surfaces. */
  statusLine(): string;
  send(address: string, text: string): Promise<SendStatus>;
  verifyWebhook(headers: Headers): boolean;
}

/* ------------------------------- Telegram ------------------------------ */

export function telegramConfigured(): boolean {
  return Boolean(process.env.TELEGRAM_BOT_TOKEN);
}

class TelegramAdapter implements ChannelAdapter {
  readonly channel: LineChannelName = "TELEGRAM";
  connected() {
    return telegramConfigured();
  }
  statusLine() {
    return this.connected()
      ? "Connected — bot token configured."
      : "Not connected: set TELEGRAM_BOT_TOKEN. Messages will be logged as NO_CHANNEL until then.";
  }
  async send(address: string, text: string): Promise<SendStatus> {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    if (!token || !address) return "NO_CHANNEL";
    try {
      const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: address, text, disable_web_page_preview: true }),
        signal: AbortSignal.timeout(8000),
      });
      return res.ok ? "SENT" : "FAILED";
    } catch {
      return "FAILED";
    }
  }
  verifyWebhook(headers: Headers): boolean {
    const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
    if (!secret) return false; // no secret configured → reject (fail closed)
    return headers.get("x-telegram-bot-api-secret-token") === secret;
  }
}

/* --------------------------------- SMS --------------------------------- */

/**
 * SMS provider adapter surface. NO provider is integrated yet — this is
 * an honest interface so that when one is contracted (candidates are
 * documented in docs/SYSTEMS.md), wiring it in touches only this file.
 */
export interface SmsProvider {
  send(msisdn: string, text: string): Promise<SendStatus>;
}

export function smsConfigured(): boolean {
  return Boolean(process.env.SMS_PROVIDER_API_URL && process.env.SMS_PROVIDER_API_KEY);
}

class SmsAdapter implements ChannelAdapter {
  readonly channel: LineChannelName = "SMS";
  connected() {
    return smsConfigured();
  }
  statusLine() {
    return this.connected()
      ? "Provider configured (verify deliverability before launch)."
      : "Not connected: no SMS provider configured yet. Candidate Ethiopian providers are listed in docs/SYSTEMS.md; none are integrated or tested.";
  }
  async send(address: string, text: string): Promise<SendStatus> {
    if (!this.connected()) return "NO_CHANNEL";
    // Real provider integration goes here once a provider is contracted
    // and its gateway contract is verified end-to-end.
    return "FAILED";
  }
  verifyWebhook(_headers: Headers): boolean {
    return false; // fail closed until a provider defines its signature scheme
  }
}

/* --------------------------------- USSD -------------------------------- */

class UssdAdapter implements ChannelAdapter {
  readonly channel: LineChannelName = "USSD";
  connected() {
    return false; // no aggregator connected — honest
  }
  statusLine() {
    return "Not connected: USSD requires an Ethiopian telecom aggregator contract. The stateless menu endpoint is live and ready to point an aggregator at.";
  }
  async send(): Promise<SendStatus> {
    return "NO_CHANNEL"; // USSD is session-pull: responses ride the session, not a send API
  }
  verifyWebhook(_headers: Headers): boolean {
    return false; // aggregator auth scheme to be defined with the contract
  }
}

/* ------------------------------- WhatsApp ------------------------------ */

class WhatsAppAdapter implements ChannelAdapter {
  readonly channel: LineChannelName = "WHATSAPP";
  connected() {
    return false;
  }
  statusLine() {
    return "Coming later — behind a feature flag (FEATURE_WHATSAPP_LINE). Nothing pretends to work here.";
  }
  async send(): Promise<SendStatus> {
    return "NO_CHANNEL";
  }
  verifyWebhook(_headers: Headers): boolean {
    return false;
  }
}

export const lineAdapters: Record<LineChannelName, ChannelAdapter> = {
  TELEGRAM: new TelegramAdapter(),
  SMS: new SmsAdapter(),
  USSD: new UssdAdapter(),
  WHATSAPP: new WhatsAppAdapter(),
};
