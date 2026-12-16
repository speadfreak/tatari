/**
 * Work Manager access control — object-level, per project.
 *
 * Roles on ProjectMember: OWNER | SITE_MANAGER | FOREMAN | ACCOUNTANT | VIEWER.
 * The project owner is always implicitly OWNER. Permission matrix mirrored
 * in docs/RBAC_MATRIX.md. Every Work Manager server action MUST call
 * requireProjectAccess / projectPermission before touching data — UI state
 * alone is never trusted (IDOR-safe: IDs from the client are checked
 * against membership on every request).
 */

export type ProjectRole = "OWNER" | "SITE_MANAGER" | "FOREMAN" | "ACCOUNTANT" | "VIEWER";

export type ProjectPermission =
  | "project.view"
  | "project.edit"
  | "project.manage_members"
  | "crew.manage"
  | "attendance.mark"
  | "attendance.edit"
  | "task.manage"
  | "worklog.create"
  | "issue.manage"
  | "payroll.view"
  | "payroll.manage"
  | "payroll.approve";

const MATRIX: Record<ProjectRole, ProjectPermission[]> = {
  OWNER: [
    "project.view",
    "project.edit",
    "project.manage_members",
    "crew.manage",
    "attendance.mark",
    "attendance.edit",
    "task.manage",
    "worklog.create",
    "issue.manage",
    "payroll.view",
    "payroll.manage",
    "payroll.approve",
  ],
  SITE_MANAGER: [
    "project.view",
    "project.edit",
    "crew.manage",
    "attendance.mark",
    "attendance.edit",
    "task.manage",
    "worklog.create",
    "issue.manage",
    "payroll.view",
  ],
  FOREMAN: [
    "project.view",
    "crew.manage",
    "attendance.mark",
    "task.manage",
    "worklog.create",
    "issue.manage",
    "payroll.view",
  ],
  ACCOUNTANT: ["project.view", "payroll.view", "payroll.manage", "payroll.approve"],
  VIEWER: ["project.view", "payroll.view"],
};

export function projectCan(role: ProjectRole, permission: ProjectPermission): boolean {
  return MATRIX[role]?.includes(permission) ?? false;
}

/**
 * Foremen may edit attendance only to FIX records (with a reason, audited);
 * they may not rewrite their own marks silently. Enforced in actions.
 */
export function attendanceEditAllowed(role: ProjectRole, isSelfMark: boolean): boolean {
  if (role === "OWNER" || role === "SITE_MANAGER") return true;
  if (role === "FOREMAN") return true; // action layer requires editReason + audit
  return false;
}
