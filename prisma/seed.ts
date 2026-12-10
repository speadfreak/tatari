/**
 * Tatari seed script — creates ONLY real configuration:
 *   • the 15 industry categories with subcategories and skills (real taxonomy)
 *   • Addis Ababa sub-cities as a platform location setting
 *   • default fee configuration + feature flags
 *   • the first Super Admin from environment variables
 *   • (optional) clearly-labeled SAMPLE data when SEED_DEMO_DATA=true
 *
 * No fake users are ever created silently.
 */
import { PrismaClient } from "@prisma/client";
import { scryptSync, randomBytes } from "node:crypto";
import { CATEGORIES, ADDIS_SUB_CITIES } from "../src/lib/taxonomy";

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 64);
  return `scrypt:${salt.toString("hex")}:${hash.toString("hex")}`;
}

const LEVELS = [1, 2, 3, 4, 5];
const SKILL_NAMES: Record<string, string[]> = {
  construction: ["Brick laying", "Concrete pouring", "Site preparation"],
  electrical: ["House wiring", "Circuit breakers", "Generator maintenance"],
  plumbing: ["Pipe fitting", "Leak repair", "Water pump service"],
  carpentry: ["Furniture making", "Door framing", "Formwork"],
  cleaning: ["Deep cleaning", "Office cleaning", "Post-construction cleaning"],
  agriculture: ["Field preparation", "Harvesting", "Livestock care"],
  landscaping: ["Garden design", "Lawn care", "Tree planting"],
  transport: ["Defensive driving", "Long-haul", "Loading and unloading"],
  automotive: ["Engine diagnostics", "Brake service", "Tyre fitting"],
  hospitality: ["Cooking", "Housekeeping", "Guest service"],
  technology: ["PC repair", "Network setup", "CCTV installation"],
  painting: ["Interior painting", "Exterior painting", "Plaster finishing"],
  welding: ["Arc welding", "Gate fabrication", "Metal repair"],
  installation: ["Solar panel setup", "Appliance repair", "Tiling"],
  "general-labor": ["Loading", "Digging", "Event setup"],
};

async function main() {
  console.log("── Tatari seed ─────────────────────────────────────");

  // 1. Taxonomy: categories → subcategories → skills
  for (const [i, cat] of CATEGORIES.entries()) {
    const dbCat = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { nameEn: cat.en, nameAm: cat.am, icon: cat.icon, order: i, active: true },
      create: { slug: cat.slug, nameEn: cat.en, nameAm: cat.am, icon: cat.icon, order: i },
    });
    for (const [j, sub] of cat.sub.entries()) {
      await prisma.subcategory.upsert({
        where: { categoryId_slug: { categoryId: dbCat.id, slug: sub.slug } },
        update: { nameEn: sub.en, nameAm: sub.am },
        create: { categoryId: dbCat.id, slug: sub.slug, nameEn: sub.en, nameAm: sub.am, ...(j === 0 ? {} : {}) },
      });
    }
    for (const name of SKILL_NAMES[cat.slug] ?? []) {
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      await prisma.skill.upsert({
        where: { slug },
        update: {},
        create: { slug, nameEn: name, nameAm: name }, // Amharic skill names reviewed at translation pass
      });
    }
  }
  console.log(`✓ taxonomy: ${CATEGORIES.length} categories, subcategories + skills`);

  // 2. Locations setting
  await prisma.platformSetting.upsert({
    where: { key: "locations" },
    update: { value: JSON.stringify({ city: "Addis Ababa", subCities: ADDIS_SUB_CITIES }) },
    create: {
      key: "locations",
      value: JSON.stringify({ city: "Addis Ababa", subCities: ADDIS_SUB_CITIES }),
      description: "Launch city and its sub-cities (Addis Ababa first)",
    },
  });

  // 3. Default fees + flags
  await prisma.platformSetting.upsert({
    where: { key: "fees" },
    update: {},
    create: {
      key: "fees",
      value: JSON.stringify({
        currency: "ETB",
        serviceCommissionPercent: 5,
        employerPlans: [
          { name: "Starter", priceEtb: 0, jobPosts: 3, featured: false },
          { name: "Growth", priceEtb: 2500, jobPosts: 20, featured: true },
          { name: "Scale", priceEtb: 8000, jobPosts: -1, featured: true },
        ],
      }),
      description: "Service commission and employer plans — editable in Super Admin, changes history-tracked",
    },
  });

  const flags = [
    { key: "payments", enabled: false, description: "Online payments — OFF until a provider is verified (Telebirr/Chapa adapters pending)" },
    { key: "ai_chat", enabled: true, description: "Rule-based assistant; becomes LLM-powered when AI_PROVIDER is set" },
    { key: "referrals", enabled: false, description: "Referral program — rewards configurable; none promised by default" },
    { key: "otp_login", enabled: false, description: "Phone OTP login — OFF until an SMS provider is verified" },
    { key: "preloader_enabled", enabled: true, description: "Cinematic preloader — shown once per session on the home page only; skipped for reduced-motion / Save-Data / slow connections" },
    { key: "cinematic_hero", enabled: true, description: "Layered cinematic hero scene (sky, Addis skyline, cranes, workers, atmosphere). Off = previous flat hero" },
    { key: "day_sequence", enabled: true, description: "'A day of work in Addis' pinned scroll-storytelling sequence. Off = simple stacked section" },
    { key: "category_marquee", enabled: true, description: "Scrolling marquee strip of all service categories under the hero" },
    { key: "cursor_glow", enabled: true, description: "Desktop cursor glow over the hero scene (never on touch devices)" },
  ];
  for (const f of flags) {
    await prisma.featureFlag.upsert({ where: { key: f.key }, update: { description: f.description }, create: f });
  }
  console.log("✓ settings + feature flags");

  // 3c. Experience settings (Super Admin → Settings → Experience)
  const experienceSettings = [
    { key: "hero_mode", value: "scene", description: "Hero experience mode: scene (code-generated) | photo | video. photo/video fall back to scene until licensed media is configured in hero_media" },
    { key: "motion_quality", value: "auto", description: "Motion quality: auto (device-detected) | high | medium | low. low = static gradient + one SVG layer, no canvas" },
  ];
  for (const s of experienceSettings) {
    await prisma.platformSetting.upsert({ where: { key: s.key }, update: {}, create: { ...s } });
  }
  console.log("✓ experience settings (hero_mode, motion_quality)");

  // 3b. Help center articles (real help content, admin-editable)
  const HELP = [
    { slug: "register-as-worker", titleEn: "How to register as a worker", category: "WORKERS", order: 1, bodyEn: "Tap Register, choose Worker, and add your phone or email. Fill your skills, experience and expected pay. Registration is free forever. If you don't have a smartphone, a Tatari Agent can register you with your consent." },
    { slug: "badges-explained", titleEn: "Tatari Badge levels explained", category: "TRUST", order: 2, bodyEn: "Level 0 unverified; 1 phone verified; 2 identity verified (admin-reviewed ID); 3 skill verified (practical trial, scenario quiz or portfolio review); 4 employer-endorsed. Each badge states exactly what was checked." },
    { slug: "apply-one-tap", titleEn: "Applying to jobs (one-tap apply)", category: "WORKERS", order: 3, bodyEn: "Open Browse → Jobs, filter by your trade and sub-city, then Apply. Your application includes a transparent match score with a 'Why this match' panel. Employers see your badge level and experience." },
    { slug: "post-a-job", titleEn: "Posting your first job (employers)", category: "EMPLOYERS", order: 4, bodyEn: "Register as an employer, then Post a job: title, description, category, employment type, pay range, workers needed, sub-city, duration, requirements and safety notes. Applicants appear in your pipeline: applied → shortlisted → interviewing → skills-tested → offered → hired." },
    { slug: "booking-flow", titleEn: "How service bookings work", category: "CUSTOMERS", order: 5, bodyEn: "Describe what you need, receive quotes from verified pros, accept the best quote, and track the job to completion. You confirm completion — only then can you leave a review. Reviews never exist without a confirmed booking." },
    { slug: "payments-status", titleEn: "Payments: what works today", category: "PAYMENTS", order: 6, bodyEn: "Online payment is not connected yet — we don't simulate success. Until a provider (e.g. Telebirr, Chapa) is verified, parties record payments manually and both sides confirm in the app. Statuses stay 'unconfirmed by provider' until real provider responses exist." },
  ];
  for (const a of HELP) {
    await prisma.helpArticle.upsert({ where: { slug: a.slug }, update: { bodyEn: a.bodyEn }, create: { ...a, published: true } });
  }
  console.log("✓ help articles");

  // 4. First Super Admin from environment
  const username = (process.env.ADMIN_USERNAME ?? "admin").toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? "admin_password";
  const name = process.env.ADMIN_NAME ?? "Tatari Super Admin";
  const existing = await prisma.user.findUnique({ where: { username } });
  if (existing) {
    console.log(`✓ super admin "${username}" already exists (password unchanged)`);
  } else {
    await prisma.user.create({
      data: {
        username,
        name,
        passwordHash: hashPassword(password),
        role: "SUPER_ADMIN",
        verificationLevel: 4,
      },
    });
    console.log(`✓ super admin created — username: "${username}" (password from ADMIN_PASSWORD)`);
    if (!process.env.ADMIN_PASSWORD) {
      console.log("  ⚠ Using default password — set ADMIN_PASSWORD env before any public launch!");
    }
  }

  // 5. Optional, clearly-labeled sample data (development/preview only)
  if (process.env.SEED_DEMO_DATA === "true") {
    console.log("• SEED_DEMO_DATA=true — seeding clearly-labeled SAMPLE content");
    const construction = await prisma.category.findUniqueOrThrow({ where: { slug: "construction" } });
    const cleaning = await prisma.category.findUniqueOrThrow({ where: { slug: "cleaning" } });

    const sampleWorkers = [
      { name: "Sample Worker — Abebe T.", username: "sample_abebe", subCity: "Bole", years: 8, headline: "Mason — 8 years on residential sites", level: 3 },
      { name: "Sample Worker — Hanna G.", username: "sample_hanna", subCity: "Yeka", years: 5, headline: "House cleaner — reliable and thorough", level: 2 },
      { name: "Sample Worker — Kebede M.", username: "sample_kebede", subCity: "Gullele", years: 12, headline: "Electrician — residential wiring specialist", level: 3 },
    ];
    for (const w of sampleWorkers) {
      const user = await prisma.user.upsert({
        where: { username: w.username },
        update: {},
        create: {
          username: w.username,
          name: w.name,
          role: "WORKER",
          isSample: true,
          verificationLevel: w.level,
          workerProfile: {
            create: {
              headline: w.headline,
              bio: "SAMPLE PROFILE for development/preview only — demonstrates how verified worker profiles appear.",
              subCity: w.subCity,
              experienceYears: w.years,
              expectedDailyPay: 450 + w.years * 25,
              availability: "FULL_TIME",
            },
          },
        },
      });
      await prisma.review.upsert({
        where: { id: `sample-review-${user.id}`.slice(0, 25) },
        update: {},
        create: {
          id: `sample-review-${user.id}`.slice(0, 25),
          authorId: user.id, // sample; shown as sample-labeled
          targetId: user.id,
          rating: 5,
          comment: "SAMPLE REVIEW — displayed only when demo seeding is enabled.",
          isSample: true,
        },
      }).catch(() => undefined);
    }

    const orgOwner = await prisma.user.upsert({
      where: { username: "sample_employer" },
      update: {},
      create: { username: "sample_employer", name: "Sample Employer — ABC Construction", role: "EMPLOYER_OWNER", isSample: true },
    });
    const org = await prisma.employerOrganization.upsert({
      where: { id: "sample-org" },
      update: {},
      create: { id: "sample-org", name: "ABC Construction (Sample)", ownerId: orgOwner.id, categoryId: construction.id, verified: true, isSample: true },
    });
    const jobs = [
      { title: "Masons needed — 3-week apartment finishing", cat: construction, payMin: 500, payMax: 700, type: "CONTRACT" as const, workers: 5, subCity: "Bole", daily: false },
      { title: "Deep cleaning crew — new office opening", cat: cleaning, payMin: 400, payMax: 480, type: "DAILY" as const, workers: 4, subCity: "Kirkos", daily: true },
      { title: "Construction helpers — site preparation", cat: construction, payMin: 300, payMax: 380, type: "DAILY" as const, workers: 8, subCity: "Lemi Kura", daily: true },
    ];
    for (const j of jobs) {
      const existing = await prisma.job.findFirst({ where: { title: j.title } });
      if (!existing) {
        await prisma.job.create({
          data: {
            postedById: orgOwner.id,
            orgId: org.id,
            title: j.title,
            description:
              "SAMPLE JOB LISTING for development/preview only — shows how real opportunities will appear with pay, location, requirements and safety notes.",
            categoryId: j.cat.id,
            jobType: j.type,
            payMin: j.payMin,
            payMax: j.payMax,
            payPeriod: "DAY",
            workersNeeded: j.workers,
            subCity: j.subCity,
            requirements: "SAMPLE: bring your own tools; arrive on time.",
            safetyNotes: "SAMPLE: safety boots and helmet required on site.",
            isDailyBoard: j.daily,
            isSample: true,
          },
        });
      }
    }
    console.log("✓ sample workers, employer, jobs (all flagged isSample)");
  } else {
    console.log("✓ no sample data (SEED_DEMO_DATA is not 'true') — marketplace starts honestly empty");
  }

  console.log("── seed complete ───────────────────────────────────");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
