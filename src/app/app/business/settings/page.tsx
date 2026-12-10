import { prisma, safeDb } from "@/lib/db";
import { requireDashboardUser } from "../../guard";
import { Badge, Card, Input, Label, Button } from "@/components/ui/primitives";
import { requestVerificationAction } from "@/actions/profile";
import { HonestNote } from "@/components/site/shared";

export const dynamic = "force-dynamic";

export default async function BusinessSettingsPage() {
  const user = await requireDashboardUser(["EMPLOYER_OWNER"]);
  const org = await safeDb(() => prisma.employerOrganization.findFirst({ where: { ownerId: user.id } }));
  const pending = await safeDb(() =>
    prisma.verificationRequest.findFirst({ where: { userId: user.id, type: "EMPLOYER", status: "PENDING" } }),
  );

  return (
    <div className="space-y-5">
      <Card>
        <p className="text-sm font-semibold">Organization profile</p>
        <dl className="mt-3 space-y-1.5 text-sm text-muted">
          <div className="flex justify-between"><dt>Name</dt><dd className="text-ink">{org?.name ?? "—"}</dd></div>
          <div className="flex justify-between"><dt>City</dt><dd className="text-ink">{org?.city ?? "Addis Ababa"}</dd></div>
          <div className="flex justify-between items-center"><dt>Verified</dt><dd><Badge tone={org?.verified ? "green" : "muted"}>{org?.verified ? "yes" : "pending"}</Badge></dd></div>
        </dl>
      </Card>

      <Card>
        <p className="text-sm font-semibold">Request employer verification</p>
        <p className="mt-1 text-xs text-muted">A verifier reviews your registration license. Approval is audit-logged and raises your trust badge.</p>
        {pending ? (
          <Badge tone="gold" className="mt-3">Verification request pending review</Badge>
        ) : org?.verified ? (
          <Badge tone="green" className="mt-3">Already verified</Badge>
        ) : (
          <form action={requestVerificationAction} className="mt-4 space-y-3">
            <input type="hidden" name="type" value="EMPLOYER" />
            <Label htmlFor="vnotes">Notes for the verifier</Label>
            <Input id="vnotes" name="notes" placeholder="Trade license number, office address, contact…" />
            <Button type="submit" size="sm">Submit request</Button>
          </form>
        )}
      </Card>

      <HonestNote>
        Team member sub-roles (owner / recruiter / viewer) and subscription management ship with the payments milestone — see docs/ROADMAP.md. No subscriptions will be charged until a payment provider is verified.
      </HonestNote>
    </div>
  );
}
