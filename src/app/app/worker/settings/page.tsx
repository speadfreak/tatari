import { requireDashboardUser } from "../../guard";
import { Card } from "@/components/ui/primitives";
import { TatariBadge } from "@/components/site/tatari-badge";
import { HonestNote } from "@/components/site/shared";

export const dynamic = "force-dynamic";

export default async function WorkerSettingsPage() {
  const user = await requireDashboardUser(["WORKER", "AGENT"]);
  return (
    <div className="space-y-4">
      <Card>
        <p className="text-sm font-semibold">Account</p>
        <dl className="mt-3 space-y-1.5 text-sm text-muted">
          <div className="flex justify-between"><dt>Name</dt><dd className="text-ink">{user.name}</dd></div>
          <div className="flex justify-between"><dt>Username</dt><dd className="text-ink">{user.username ?? "—"}</dd></div>
          <div className="flex justify-between"><dt>Phone</dt><dd className="text-ink">{user.phone ?? "—"}</dd></div>
          <div className="flex justify-between"><dt>Email</dt><dd className="text-ink">{user.email ?? "—"}</dd></div>
          <div className="flex justify-between items-center"><dt>Badge level</dt><dd><TatariBadge level={user.verificationLevel} size={36} withLabel={false} /></dd></div>
        </dl>
      </Card>
      <HonestNote>
        Language, privacy and notification preference controls expand when the SMS/email provider is connected. Data export and account deletion ship with the privacy tooling milestone (docs/ROADMAP.md).
      </HonestNote>
    </div>
  );
}
