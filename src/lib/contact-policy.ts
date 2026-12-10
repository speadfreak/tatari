import { prisma } from "@/lib/db";

/**
 * Worker-controlled contact policy — pure helpers shared by server
 * components and client components. (Server action files may only export
 * async functions, so the constants live here.)
 */

export type ContactPolicy = "NONE" | "CHAT_ONLY" | "CALL_REQUEST" | "AFTER_BOOKING";

export const CONTACT_POLICIES: { value: ContactPolicy; labelKey: string; hintKey: string }[] = [
  { value: "NONE", labelKey: "contact.policyNone", hintKey: "contact.policyNoneHint" },
  { value: "CHAT_ONLY", labelKey: "contact.policyChat", hintKey: "contact.policyChatHint" },
  { value: "CALL_REQUEST", labelKey: "contact.policyCall", hintKey: "contact.policyCallHint" },
  { value: "AFTER_BOOKING", labelKey: "contact.policyBooking", hintKey: "contact.policyBookingHint" },
];

export function policyAllows(policy: string): boolean {
  return policy === "CHAT_ONLY" || policy === "CALL_REQUEST" || policy === "AFTER_BOOKING";
}

/** Requester has a confirmed booking or a hired application with the worker. */
export async function hasConfirmedRelationship(workerId: string, requesterId: string): Promise<boolean> {
  const booking = await prisma.booking.findFirst({
    where: {
      status: { in: ["ACCEPTED", "COMPLETED"] },
      workerId,
      request: { customerId: requesterId },
    },
    select: { id: true },
  });
  if (booking) return true;
  const hired = await prisma.application.findFirst({
    where: {
      workerId: requesterId,
      status: "HIRED",
      job: { org: { ownerId: workerId } },
    },
    select: { id: true },
  });
  return Boolean(hired);
}
