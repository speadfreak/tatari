import { prisma, safeDb } from "./db";

export type AuditInput = {
  action:
    | "LOGIN"
    | "LOGIN_FAILED"
    | "LOGOUT"
    | "CREATE"
    | "UPDATE"
    | "DELETE"
    | "APPROVE"
    | "REJECT"
    | "SUSPEND"
    | "RESTORE"
    | "CONFIG"
    | "VERIFY"
    | "CLAIM"
    | "CONFIRM"
    | "TRANSITION"
    | "NOTIFY"
    | "AI"
    | "FEE"
    | "SAFETY";
  entity: string;
  entityId?: string;
  actorId?: string | null;
  before?: unknown;
  after?: unknown;
  ip?: string;
};

/**
 * Immutable audit trail. Writes are best-effort: an audit failure must
 * never crash the primary operation, but failures are logged loudly.
 */
export async function audit(input: AuditInput): Promise<void> {
  await safeDb(() =>
    prisma.auditLog.create({
      data: {
        action: input.action,
        entity: input.entity,
        entityId: input.entityId,
        actorId: input.actorId ?? undefined,
        before: input.before === undefined ? undefined : JSON.stringify(input.before),
        after: input.after === undefined ? undefined : JSON.stringify(input.after),
        ip: input.ip,
      },
    }),
  );
}
