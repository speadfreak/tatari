import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { RegisterForm } from "@/components/app/auth-forms";
import { ADMIN_ROLES } from "@/lib/rbac";

export const metadata: Metadata = {
  title: "Register — join Tatari",
  description: "Create your free Tatari account: workers, employers, customers and agents. Free forever for workers.",
};

export const dynamic = "force-dynamic";

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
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
  const { role } = await searchParams;
  return (
    <div className="grid min-h-dvh place-items-center px-4 py-24">
      <RegisterForm initialRole={role} />
    </div>
  );
}
