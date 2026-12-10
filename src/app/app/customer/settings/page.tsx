import { requireDashboardUser } from "../../guard";
import { Card } from "@/components/ui/primitives";
import { HonestNote } from "@/components/site/shared";

export const dynamic = "force-dynamic";

export default async function CustomerSettingsPage() {
  const user = await requireDashboardUser(["CUSTOMER"]);
  return (
    <div className="space-y-4">
      <Card>
        <p className="text-sm font-semibold">Account</p>
        <dl className="mt-3 space-y-1.5 text-sm text-muted">
          <div className="flex justify-between"><dt>Name</dt><dd className="text-ink">{user.name}</dd></div>
          <div className="flex justify-between"><dt>Phone</dt><dd className="text-ink">{user.phone ?? "—"}</dd></div>
          <div className="flex justify-between"><dt>Email</dt><dd className="text-ink">{user.email ?? "—"}</dd></div>
        </dl>
      </Card>
      <HonestNote>
        Saved professionals, quiet hours and data-export tools ship with the privacy milestone (docs/ROADMAP.md). No tracking exists today — see the Cookie Notice.
      </HonestNote>
    </div>
  );
}
