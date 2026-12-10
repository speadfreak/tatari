import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

/** Convenience route — the new-request form lives on the dashboard. */
export default function NewRequestPage() {
  redirect("/app/customer");
}
