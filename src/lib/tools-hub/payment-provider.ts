/**
 * Tools & Materials Hub — PaymentProvider adapter surface.
 *
 * HONEST MONEY RULE: until a real provider is contracted and verified,
 * the only mode is MANUAL RECORDING — a buyer records that a payment
 * happened outside Tatari and the supplier confirms it. Two-sided
 * acknowledgment or it stays unconfirmed. Tatari never moves money and
 * never charges workers.
 */

export interface PaymentProvider {
  readonly id: string;
  connected(): boolean;
  statusLine(lang: "en" | "am"): string;
  /**
   * Returns a reference for a recorded payment attempt, or null when no
   * provider is connected. This NEVER actually charges anyone until a
   * provider adapter implements real money movement — which none does.
   */
  initiatePayment(params: { orderId: string; amountEtb: number; payerNote: string }): Promise<{ ref: string } | null>;
}

class ManualRecordProvider implements PaymentProvider {
  readonly id = "MANUAL_RECORD";
  connected() {
    return true; // manual recording is always available — it records, it doesn't move money
  }
  statusLine(lang: "en" | "am") {
    return lang === "am"
      ? "ገንዘብ በታታሪ አይተላለፍም። ክፍያዎች የሚመዘገቡት ውጭ ከታታሪ ከተከናወኑ ብቻ ነው — በሁለት ጎን ማረጋገጫ።"
      : "Tatari records payments, it does not move money. Payments are recorded only when they happened outside Tatari, with two-sided confirmation.";
  }
  async initiatePayment(): Promise<{ ref: string } | null> {
    return null; // honest: manual mode never initiates
  }
}

export const manualPaymentProvider: PaymentProvider = new ManualRecordProvider();

export function activePaymentProvider(): PaymentProvider {
  // Provider selection lands here once a real gateway is contracted.
  return manualPaymentProvider;
}
