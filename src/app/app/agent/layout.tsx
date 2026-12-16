import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { AppShell, type ShellLink } from "@/components/app/app-shell";


export const dynamic = "force-dynamic";

export default async function AgentAppLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=app");
  if (user.role !== "AGENT") redirect("/");

  const links: ShellLink[] = [
    { href: "/app/agent", label: "Register a worker", icon: "ClipboardList" },
    { href: "/app/agent/line", label: "Line console", icon: "PhoneCall" },
    { href: "/browse/jobs", label: "Job board", icon: "UserCheck" },
  ];

  return (
    <AppShell links={links} user={{ name: user.name, role: user.role }} title="Agent console">
      {children}
    </AppShell>
  );
}
