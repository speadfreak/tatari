import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { AppShell, type ShellLink } from "@/components/app/app-shell";


export const dynamic = "force-dynamic";

export default async function WorkerAppLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=app");
  if (user.role !== "WORKER" && user.role !== "AGENT") redirect("/");

  const links: ShellLink[] = [
    { href: "/app/worker", label: "Dashboard", icon: "LayoutDashboard" },
    { href: "/app/worker/quick", label: "Quick Jobs", icon: "Zap" },
    { href: "/app/worker/work", label: "My work", icon: "HardHat" },
    { href: "/app/worker/profile", label: "My profile", icon: "UserRound" },
    { href: "/browse/jobs", label: "Find work", icon: "Wallet" },
    { href: "/app/worker/bookings", label: "Bookings", icon: "CalendarCheck2" },
    { href: "/app/worker/notifications", label: "Alerts", icon: "BellRing" },
    { href: "/app/tools", label: "Materials", icon: "PackageSearch" },
    { href: "/safety", label: "Safety", icon: "ShieldCheck" },
    { href: "/insights", label: "Labor Insights", icon: "ChartNoAxesCombined" },
    { href: "/app/worker/settings", label: "Settings", icon: "Settings" },
  ];

  return (
    <AppShell links={links} user={{ name: user.name, role: user.role }} title="Worker dashboard">
      {children}
    </AppShell>
  );
}
