import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MapPin, Briefcase, ShieldAlert } from "lucide-react";
import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { getLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/dict-server";
import { Badge, Card, Avatar } from "@/components/ui/primitives";
import { TatariBadge } from "@/components/site/tatari-badge";
import { SampleBadge } from "@/components/site/shared";
import { formatMoney } from "@/lib/utils";
import { policyAllows, hasConfirmedRelationship } from "@/lib/contact-policy";
import { ContactRequestForm } from "@/components/app/contact-request-form";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  return {
    title: `Worker profile — ${decodeURIComponent(username)} | Tatari`,
    description: "Verified skilled worker profile on Tatari — badge level, experience and contact preferences controlled by the worker.",
    robots: { index: false, follow: true },
  };
}

/**
 * Public worker profile. Contact is worker-controlled:
 *  - the phone number is NEVER rendered publicly;
 *  - it appears only to a signed-in requester the worker explicitly
 *    accepted, or (AFTER_BOOKING policy) after a confirmed booking/hire;
 *  - every interaction is audit-logged and blockable.
 */
export default async function WorkerProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username: raw } = await params;
  const username = decodeURIComponent(raw).toLowerCase();
  const d = getDictionary(await getLocale());
  const viewer = await getSessionUser();

  const workerSelect = {
    id: true,
    name: true,
    username: true,
    role: true,
    isActive: true,
    isSample: true,
    verificationLevel: true,
    phone: true,
    workerProfile: {
      select: {
        headline: true,
        bio: true,
        subCity: true,
        experienceYears: true,
        expectedDailyPay: true,
        availability: true,
        contactPolicy: true,
        skills: { select: { skill: { select: { nameEn: true, nameAm: true } } } },
      },
    },
  } as const;

  type WorkerResult = {
    id: string;
    name: string;
    username: string | null;
    role: string;
    isActive: boolean;
    isSample: boolean;
    verificationLevel: number;
    phone: string | null;
    workerProfile: {
      headline: string | null;
      bio: string | null;
      subCity: string | null;
      experienceYears: number;
      expectedDailyPay: number | null;
      availability: string | null;
      contactPolicy: string;
      skills: { skill: { nameEn: string; nameAm: string } }[];
    } | null;
  };

  const usernameLookup = isDbConfigured()
    ? ((await safeDb(() =>
        prisma.user.findUnique({ where: { username }, select: workerSelect }),
      )) as WorkerResult | null)
    : null;

  // Fallback: some workers have no username yet — the listing links their id.
  let worker: WorkerResult | null = usernameLookup;
  if (!worker && isDbConfigured() && raw.length > 20) {
    worker = await safeDb(() =>
      prisma.user.findUnique({
        where: { id: raw },
        select: workerSelect,
      }),
    );
  }

  if (!worker || !worker.isActive || !worker.workerProfile || (worker.role !== "WORKER" && worker.role !== "AGENT")) {
    notFound();
  }

  const profile = worker.workerProfile;
  const policy = profile.contactPolicy;
  const contactOpen = policyAllows(policy);

  // State of this viewer's contact relationship with the worker.
  let shared = false;
  let pending = false;
  let declined = false;
  let alreadyAllowed = false;
  if (viewer && contactOpen) {
    if (viewer.id !== worker.id) {
      const existing = await safeDb(() =>
        prisma.contactRequest.findFirst({
          where: { workerId: worker.id, requesterId: viewer.id },
          orderBy: { createdAt: "desc" },
          select: { status: true },
        }),
      );
      shared = existing?.status === "SHARED";
      pending = existing?.status === "PENDING";
      declined = existing?.status === "DECLINED";
      if (policy === "AFTER_BOOKING") {
        alreadyAllowed = await hasConfirmedRelationship(worker.id, viewer.id);
      }
      // CHAT_ONLY never reveals the number; CALL_REQUEST only after explicit share.
      if (policy === "CHAT_ONLY") {
        shared = false;
        alreadyAllowed = false;
      }
    }
  }

  const showNumber = Boolean(viewer && viewer.id !== worker.id && worker.phone && (shared || alreadyAllowed));

  return (
    <div className="px-4 pb-24 pt-28 sm:px-6">
      <div className="mx-auto max-w-3xl space-y-6">
        <Card className="p-6">
          <div className="flex flex-wrap items-center gap-4">
            <Avatar name={worker.name} className="size-16" />
            <div className="min-w-0 flex-1">
              <h1 className="flex items-center gap-2 font-display text-2xl font-bold">
                {worker.name} {worker.isSample && <SampleBadge />}
              </h1>
              <p className="text-sm text-muted">{profile.headline ?? "Skilled worker"}</p>
            </div>
            <TatariBadge level={worker.verificationLevel} size={44} withLabel />
          </div>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {profile.subCity && (
              <Badge tone="muted">
                <MapPin className="size-3" aria-hidden="true" /> {profile.subCity}
              </Badge>
            )}
            <Badge tone="muted">
              <Briefcase className="size-3" aria-hidden="true" /> {profile.experienceYears}+ {d.browse.experienceYears}
            </Badge>
            {profile.availability && <Badge tone="muted">{profile.availability.replace("_", " ")}</Badge>}
            {profile.expectedDailyPay && (
              <Badge tone="gold">~{formatMoney(profile.expectedDailyPay)}{d.common.perDay}</Badge>
            )}
          </div>

          {profile.bio && <p className="mt-4 text-sm leading-relaxed text-muted">{profile.bio}</p>}

          {profile.skills.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {profile.skills.map((s) => (
                <Badge key={s.skill.nameEn} tone="muted">{s.skill.nameEn}</Badge>
              ))}
            </div>
          )}
        </Card>

        {/* Contact zone — worker-controlled, default off */}
        <Card className="p-6">
          <h2 className="font-display text-lg font-bold">{d.contact.profileTitle}</h2>
          {!contactOpen ? (
            <p className="mt-2 flex items-start gap-2 text-sm text-muted">
              <ShieldAlert className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" />
              {d.contact.notAccepting}
            </p>
          ) : showNumber ? (
            <div className="mt-2 flex items-start gap-2 rounded-xl border border-green/40 bg-green-soft p-4 text-sm">
              <span className="font-semibold text-green">{d.contact.numberLabel}:</span>
              <a href={`tel:${worker.phone}`} className="font-bold text-green hover:underline">{worker.phone}</a>
            </div>
          ) : (
            <div className="mt-3">
              <ContactRequestForm
                workerId={worker.id}
                kind={policy === "CHAT_ONLY" ? "MESSAGE" : "CALL"}
                shared={shared}
                pending={pending}
                declined={declined}
                alreadyAllowed={alreadyAllowed}
                workerName={worker.name}
              />
            </div>
          )}
          {!viewer && contactOpen && (
            <p className="mt-3 text-xs text-muted">
              {d.contact.signInNote}{" "}
              <Link href="/login?next=app" className="font-medium text-gold hover:underline">
                {d.common.login}
              </Link>
            </p>
          )}
        </Card>
      </div>
    </div>
  );
}
