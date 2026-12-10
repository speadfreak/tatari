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

export default async function LoginPage() {
  const user = await getSessionUser();
  if (user) {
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
      <LoginForm />
    </div>
  );
}
