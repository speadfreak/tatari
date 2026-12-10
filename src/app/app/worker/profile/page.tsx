import { prisma, safeDb } from "@/lib/db";
import { requireDashboardUser } from "../../guard";
import { WorkerProfileForm } from "@/components/app/worker-profile-form";
import { Card } from "@/components/ui/primitives";
import { TatariBadge } from "@/components/site/tatari-badge";

export const dynamic = "force-dynamic";

export default async function WorkerProfilePage() {
  const user = await requireDashboardUser(["WORKER", "AGENT"]);
  const profile = await safeDb(() => prisma.workerProfile.findUnique({ where: { userId: user.id } }));

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <Card>
        <h2 className="mb-5 font-display text-lg font-semibold">Edit profile</h2>
        <WorkerProfileForm
          profile={
            profile
              ? {
                  headline: profile.headline,
                  bio: profile.bio,
                  subCity: profile.subCity,
                  radiusKm: profile.radiusKm,
                  experienceYears: profile.experienceYears,
                  expectedDailyPay: profile.expectedDailyPay,
                  availability: profile.availability,
                  workPassportPublic: profile.workPassportPublic,
                }
              : null
          }
        />
      </Card>
      <div className="space-y-4">
        <Card className="text-center">
          <p className="text-xs uppercase tracking-widest text-muted">Tatari Badge</p>
          <div className="mt-4 flex justify-center">
            <TatariBadge level={user.verificationLevel} size={72} />
          </div>
          <p className="mt-4 text-xs leading-relaxed text-muted">
            Verify your identity and skills to climb the ladder. Each level states exactly what was checked.
          </p>
        </Card>
        <Card>
          <p className="text-sm font-semibold">Work Passport</p>
          <p className="mt-2 text-xs leading-relaxed text-muted">
            When public, your profile gets a shareable link and printable QR code — show your verified history to anyone, even offline.
          </p>
        </Card>
      </div>
    </div>
  );
}
