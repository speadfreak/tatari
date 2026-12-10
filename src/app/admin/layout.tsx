import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { can, type Permission } from "@/lib/rbac";
import { AdminShell, type AdminLink } from "@/components/admin/admin-shell";


export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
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
