import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { AppShell, type ShellLink } from "@/components/app/app-shell";


export const dynamic = "force-dynamic";

export default async function BusinessAppLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=app");
  if (user.role !== "EMPLOYER_OWNER") redirect("/");

  const links: ShellLink[] = [
    { href: "/app/business", label: "Dashboard", icon: "Building2" },
    { href: "/app/business/post", label: "Post a job", icon: "FilePlus2" },
    { href: "/app/business/quick", label: "Quick Jobs", icon: "Zap" },
    { href: "/app/business/work", label: "Work Manager", icon: "HardHat" },
    { href: "/app/business/applicants", label: "Applicants", icon: "UsersRound" },
    { href: "/browse/professionals", label: "Talent search", icon: "ClipboardList" },
    { href: "/app/tools", label: "Materials & tools", icon: "PackageSearch" },
    { href: "/insurance", label: "Insurance", icon: "Umbrella" },
    { href: "/app/business/settings", label: "Company", icon: "Settings" },
  ];

  return (
    <AppShell links={links} user={{ name: user.name, role: user.role }} title="Business dashboard">
      {children}
    </AppShell>
  );
}
