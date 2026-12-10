import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { LoginForm } from "@/components/app/auth-forms";
import { ADMIN_ROLES } from "@/lib/rbac";

export const metadata: Metadata = {
  title: "Log in",
  description: "Log in to your Tatari account — workers, employers, customers and admins.",
};

export const dynamic = "force-dynamic";

/**
 * `next` tells login where to send the user afterwards:
 *   ?next=dashboard → /dashboard (which re-routes by role)
 *   ?next=app       → the user's own workspace
 *   ?next=admin     → /admin (admins only; others land in their workspace)
 */
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next.slice(0, 120) : undefined;

  const user = await getSessionUser();
  if (user) {
    if (next === "dashboard") redirect("/dashboard");
    if (next === "admin") {
      redirect(ADMIN_ROLES.includes(user.role) ? "/admin" : "/dashboard");
    }
    redirect(
      ADMIN_ROLES.includes(user.role)
        ? "/admin"
        : user.role === "EMPLOYER_OWNER"
          ? "/app/business"
          : user.role === "CUSTOMER"
            ? "/app/customer"
            : "/app/worker",
    );
  }
  return (
    <div className="grid min-h-dvh place-items-center px-4 py-24">
      <LoginForm next={next} />
    </div>
  );
}
