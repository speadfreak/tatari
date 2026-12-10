import { requireDashboardUser } from "../../guard";
import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { getLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/dict-server";
import { Card } from "@/components/ui/primitives";
import { TatariBadge } from "@/components/site/tatari-badge";
import { HonestNote } from "@/components/site/shared";
import { ContactPolicyForm } from "@/components/app/contact-policy-form";
import { ShieldAlert } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function WorkerSettingsPage() {
  const user = await requireDashboardUser(["WORKER", "AGENT"]);
  const d = getDictionary(await getLocale());

  const profile = isDbConfigured()
    ? await safeDb(() =>
        prisma.workerProfile.findUnique({
          where: { userId: user.id },
          select: { contactPolicy: true },
        }),
      )
    : null;
  const policy = profile?.contactPolicy ?? "NONE";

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

      <Card>
        <p className="flex items-center gap-2 text-sm font-semibold">
          <ShieldAlert className="size-4 text-gold" aria-hidden="true" />
          {d.contact.settingsTitle}
        </p>
        <p className="mt-1 text-xs text-muted">{d.contact.settingsIntro}</p>
        <div className="mt-4">
          <ContactPolicyForm current={policy} />
        </div>
      </Card>

      <HonestNote>
        Language, privacy and notification preference controls expand when the SMS/email provider is connected. Data export and account deletion ship with the privacy tooling milestone (docs/ROADMAP.md).
      </HonestNote>
    </div>
  );
}
