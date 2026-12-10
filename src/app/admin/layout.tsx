import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { getSessionUser } from "@/lib/auth";
import { can, type Permission } from "@/lib/rbac";
import { AdminShell, type AdminLink } from "@/components/admin/admin-shell";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false, nocache: true },
};

export const dynamic = "force-dynamic";

/**
 * Defense-in-depth: the middleware already hides /admin without the gate
 * cookie — this server-side check runs too, so the panel can never render
 * even if middleware behavior changes.
 */
async function hasGate(): Promise<boolean> {
  const jar = await cookies();
  const provided = jar.get("tatari_gate")?.value;
  if (!provided) return false;
  const secret = process.env.SESSION_SECRET ?? "";
  const hash = process.env.ADMIN_GATE_HASH ?? "";
  const expected = createHash("sha256").update(`${hash}:${secret}`).digest("hex");
  return provided === expected;
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!(await hasGate())) {
    // Genuine 404 at the same URL — no redirect, no hint.
    notFound();
  }

  const user = await getSessionUser();
  if (!user) redirect("/login?next=admin");

  const has = (p: Permission) => can(user.role, p);
  if (!has("admin.access")) redirect("/");

  const all: (AdminLink & { perm: Permission })[] = [
    { href: "/admin", label: "Overview", icon: "LayoutDashboard", perm: "admin.access" },
    { href: "/admin/users", label: "Users", icon: "Users", perm: "admin.users" },
    { href: "/admin/verification", label: "Verification", icon: "BadgeCheck", perm: "admin.verify" },
    { href: "/admin/moderation", label: "Moderation", icon: "Flag", perm: "admin.moderate" },
    { href: "/admin/content", label: "Content", icon: "FileText", perm: "admin.content" },
    { href: "/admin/leads", label: "Support inbox", icon: "Inbox", perm: "admin.leads" },
    { href: "/admin/settings", label: "Settings & fees", icon: "Settings", perm: "admin.settings" },
    { href: "/admin/audit", label: "Audit log", icon: "FileClock", perm: "admin.audit" },
  ];
  const links = all.filter((l) => has(l.perm));

  return (
    <AdminShell links={links} user={{ name: user.name, role: user.role }}>
      {children}
    </AdminShell>
  );
}
