import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { ADMIN_ROLES } from "@/lib/rbac";

export const metadata: Metadata = {
  title: "My dashboard",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

/**
 * One stable address for "my dashboard" — it never 404s for a signed-in
 * user. It sends each role to its own workspace:
 *   admin roles → /admin (stealth-gated console)
 *   employer    → /app/business
 *   customer    → /app/customer
 *   worker/agent→ /app/worker
 * Signed-out visitors go to login and land back here afterwards.
 */
export default async function DashboardRedirectPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=dashboard");

  if (ADMIN_ROLES.includes(user.role)) redirect("/admin");
  if (user.role === "EMPLOYER_OWNER") redirect("/app/business");
  if (user.role === "CUSTOMER") redirect("/app/customer");
  if (user.role === "WORKER" || user.role === "AGENT") redirect("/app/worker");
  redirect("/");
}
