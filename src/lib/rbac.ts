import { Role } from "@prisma/client";

/**
 * RBAC permission matrix — the single source of truth (mirrored in
 * docs/RBAC_MATRIX.md). Enforced server-side; the UI merely reflects it.
 */

export type Permission =
  | "admin.access"
  | "admin.users"
  | "admin.verify"
  | "admin.moderate"
  | "admin.content"
  | "admin.settings"
  | "admin.audit"
  | "admin.leads"
  | "admin.reports"
  | "impersonate"
  | "finance.view"
  | "ai.manage"
  | "seo.manage"
  | "jobs.post"
  | "jobs.apply"
  | "services.book"
  | "services.quote"
  | "agent.register"
  | "content.edit";

const ALL_ADMIN: Permission[] = [
  "admin.access",
  "admin.users",
  "admin.verify",
  "admin.moderate",
  "admin.content",
  "admin.settings",
  "admin.audit",
  "admin.leads",
  "admin.reports",
  "impersonate",
  "finance.view",
  "ai.manage",
  "seo.manage",
];

export const RBAC: Record<Role, Permission[]> = {
  SUPER_ADMIN: ALL_ADMIN,
  ADMIN: ALL_ADMIN.filter((p) => p !== "impersonate" && p !== "ai.manage"),
  MODERATOR: ["admin.access", "admin.moderate", "admin.reports"],
  VERIFIER: ["admin.access", "admin.verify"],
  SUPPORT: ["admin.access", "admin.leads", "admin.reports"],
  FINANCE: ["admin.access", "finance.view"],
  CONTENT_EDITOR: ["admin.access", "admin.content"],
  SEO_MANAGER: ["admin.access", "seo.manage"],
  AGENT: ["agent.register"],
  WORKER: ["jobs.apply", "services.quote", "agent.register"],
  EMPLOYER_OWNER: ["jobs.post", "services.book"],
  CUSTOMER: ["services.book"],
};

export function can(role: Role, permission: Permission): boolean {
  return RBAC[role]?.includes(permission) ?? false;
}

/** Admin-panel-capable roles. */
export const ADMIN_ROLES: Role[] = [
  Role.SUPER_ADMIN,
  Role.ADMIN,
  Role.MODERATOR,
  Role.VERIFIER,
  Role.SUPPORT,
  Role.FINANCE,
  Role.CONTENT_EDITOR,
  Role.SEO_MANAGER,
];
