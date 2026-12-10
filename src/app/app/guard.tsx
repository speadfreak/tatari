import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Guard shared by all role dashboards. */
export async function requireDashboardUser(roles: string[]) {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=app");
  if (!roles.includes(user.role)) redirect("/");
  return user;
}
