import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

/** Convenience route — requests & quotes live on the dashboard. */
export default function RequestsPage() {
  redirect("/app/customer");
}
