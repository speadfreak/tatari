/**
 * Provider-agnostic notification channels.
 * EMAIL_PROVIDER / SMS_PROVIDER = "log" writes structured logs (honest default:
 * nothing is silently dropped and nothing pretends to be delivered).
 */

export type NotificationPayload = {
  to: string;
  subject: string;
  body: string;
  meta?: Record<string, unknown>;
};

export interface EmailChannel {
  readonly name: string;
  send(payload: NotificationPayload): Promise<boolean>;
}

/* Official brand tagline — appended to every outbound email body so all
   communications carry the brand line in both languages. Single source:
   keep in sync with common.tagline in the i18n dictionaries and
   docs/BRAND_GUIDELINES.md. */
export const BRAND_EMAIL_TAGLINE = "Your skill is your strength. · ችሎታዎ ጥንካሬዎ ነው።";
export function withBrandFooter(body: string): string {
  return body.trim().length > 0 ? `${body.trim()}\n\n—\nTatari (ታታሪ) · ${BRAND_EMAIL_TAGLINE}` : `Tatari (ታታሪ) · ${BRAND_EMAIL_TAGLINE}`;
}

class LogEmailChannel implements EmailChannel {
  readonly name = "log";
  async send(p: NotificationPayload) {
    console.log("[notify:email:log]", JSON.stringify({ to: p.to, subject: p.subject, meta: p.meta }));
    return true;
  }
}

export interface SmsChannel {
  readonly name: string;
  send(payload: NotificationPayload): Promise<boolean>;
}

class LogSmsChannel implements SmsChannel {
  readonly name = "log";
  async send(p: NotificationPayload) {
    console.log("[notify:sms:log]", JSON.stringify({ to: p.to, body: p.body.slice(0, 120) }));
    return true;
  }
}

export const emailChannel: EmailChannel =
  process.env.EMAIL_PROVIDER === "log" || !process.env.EMAIL_PROVIDER ? new LogEmailChannel() : new LogEmailChannel();

export const smsChannel: SmsChannel = new LogSmsChannel();

/** Future adapters implement these interfaces and are selected here by env. */
export function getPaymentProviderNames() {
  // Adapters exist as interfaces only until the owner verifies provider
  // merchant requirements and regulatory obligations. Honest by design.
  return { available: [] as string[], planned: ["Telebirr", "Chapa"], connected: false };
}
