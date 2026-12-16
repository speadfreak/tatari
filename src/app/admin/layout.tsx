import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { cookies } from "next/headers";
import { getSessionUser } from "@/lib/auth";
import { can, type Permission } from "@/lib/rbac";
import { AdminShell, type AdminLink } from "@/components/admin/admin-shell";
import { GATE_COOKIE, gateToken } from "@/lib/admin-gate";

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
  const provided = jar.get(GATE_COOKIE)?.value;
  if (!provided) return false;
  return provided === (await gateToken());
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
    { href: "/admin/quick-jobs", label: "Quick Jobs ops", icon: "Zap", perm: "quickjobs.manage" },
    { href: "/admin/ai", label: "AI console", icon: "Gauge", perm: "ai.manage" },
    { href: "/admin/revenue", label: "Revenue", icon: "Wallet", perm: "finance.view" },
    { href: "/admin/settings", label: "Settings & fees", icon: "Settings", perm: "admin.settings" },
    { href: "/admin/line", label: "Line ops", icon: "PhoneCall", perm: "admin.settings" },
    { href: "/admin/tools", label: "Tools hub ops", icon: "PackageSearch", perm: "admin.verify" },
    { href: "/admin/safety", label: "Safety & insurance", icon: "ShieldCheck", perm: "admin.moderate" },
    { href: "/admin/insights", label: "Labor insights", icon: "ChartNoAxesCombined", perm: "admin.settings" },
    { href: "/admin/audit", label: "Audit log", icon: "FileClock", perm: "admin.audit" },
  ];
  const links = all.filter((l) => has(l.perm));

  return (
    <AdminShell links={links} user={{ name: user.name, role: user.role }}>
      {children}
    </AdminShell>
  );
}
