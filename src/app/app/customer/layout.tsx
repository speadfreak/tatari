import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { AppShell, type ShellLink } from "@/components/app/app-shell";


export const dynamic = "force-dynamic";

export default async function CustomerAppLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=app");
  if (user.role !== "CUSTOMER") redirect("/");

  const links: ShellLink[] = [
    { href: "/app/customer", label: "Dashboard", icon: "LayoutDashboard" },
    { href: "/app/customer/new", label: "New request", icon: "CalendarPlus" },
    { href: "/browse/professionals", label: "Find pros", icon: "Search" },
    { href: "/app/customer/requests", label: "My requests", icon: "FileText" },
    { href: "/app/customer/settings", label: "Settings", icon: "Settings" },
  ];

  return (
    <AppShell links={links} user={{ name: user.name, role: user.role }} title="Customer dashboard">
      {children}
    </AppShell>
  );
}
