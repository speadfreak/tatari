# TATARI — Page Hierarchy

Sitemap of all routes in v0.1 plus the component tree. Marketing pages render statically; `/app/*` and `/admin/*` are dynamic and session-gated.

## 1. Public site

```
/                        # Home — value props for the three user groups, honest launch state
├── /workers             # For skilled workers — free registration pitch, Work Passport, badge ladder
├── /business            # For employers — job posting, crew hiring, employer verification
├── /services            # For customers — browse categories by sub-city, booking flow pitch
├── /browse              # Jobs and professionals tabs (live data; empty states with "Be the first")
├── /about               # Mission, ታታሪ meaning, Joseph James credit
├── /pricing             # Fees from PlatformSetting; workers-free commitment stated
├── /trust               # Verification ladder L0–L4, Skills Check, safety roadmap, disclaimers
├── /partners            # Partner lead form → /api/v1/leads (type PARTNER)
├── /contact             # Contact form → /api/v1/leads (type CONTACT)
├── /help                # Help center index; /help/[slug] articles
├── /stories             # Real worker stories only; /stories/[slug]
├── /terms  /privacy  /cookies   # Legal; English with Amharic summary planned
├── /login               # Credentials login (username OR email OR phone)
└── /register            # Role choice: worker / employer / customer
```

## 2. Worker app — `/app/worker/*`

```
/app/worker
├── dashboard            # Applications, bookings, notifications snapshot
├── profile              # Work Passport editor (category, skills, day rate, availability)
├── skills               # WorkerSkill management
├── applications         # Pipeline statuses: APPLIED → … → HIRED
├── jobs                 # Job search filtered by category/sub-city/type
├── bookings             # Confirmed service engagements
├── verification         # Ladder status; identity upload → VerificationRequest
├── messages             # Threads
└── notifications
```

## 3. Business app — `/app/business/*`

```
/app/business
├── dashboard            # Active jobs, applicants, hires
├── organization         # EmployerOrganization profile + members
├── jobs
│   ├── new              # Create job (DRAFT → PUBLISHED)
│   ├── [id]             # Applicants pipeline + skills testing
│   └── list             # All postings with statuses
├── quotes               # Incoming quotations on org work requests
├── bookings             # Confirmed engagements
├── verification         # Employer verification (unlocks bulk hiring)
├── messages
└── notifications
```

## 4. Customer app — `/app/customer/*`

```
/app/customer
├── dashboard
├── requests
│   ├── new              # ServiceRequest form (category, sub-city, schedule, budget)
│   └── [id]             # Quotation list → accept → booking; disclaimers inline
├── bookings             # Scheduled/completed jobs; review after completion
├── professionals        # Saved pros (real profiles only)
├── messages
└── notifications
```

## 5. Admin — `/admin/*` (role-gated; login via main `/login`)

```
/admin
├── (dashboard)          # Real-data KPIs, zero states shown as zero
├── users                # Search, suspend, role context
├── verifications        # PENDING queue for IDENTITY/SKILL/EMPLOYER/AGENT
├── jobs                 # Moderation: PUBLISHED/PAUSED/CLOSED/FLAGGED
├── reports              # Disputes and abuse reports
├── content              # FAQ, help articles, stories (CONTENT_EDITOR)
├── leads                # Support inbox (CONTACT/PARTNER/WAITLIST)
├── audit                # AuditLog viewer
├── taxonomy             # Category/subcategory/skill manager (planned)
├── settings             # Fees + PlatformSetting (SUPER_ADMIN, with change history)
├── flags                # FeatureFlag toggles (SUPER_ADMIN)
└── ai                   # AI logs + kill switch (SUPER_ADMIN)
```

Super-Admin-only extras live in the admin shell nav conditionally: role management, configuration history, AI controls, feature flags.

## 6. Component tree

```
RootLayout (theme + fonts + i18n provider + Lenis/Motion providers)
├── SiteChrome (public routes)
│   ├── Navbar — logo, EN/AM switcher, theme toggle, nav links, login/register
│   ├── main — page content, TibebDivider between sections
│   ├── Footer — links, legal, "Designed & developed by Joseph James"
│   ├── BackToTop
│   ├── AiLauncher — help assistant, honest AI labeling, escalation
│   └── CookieBanner
├── AppShell (per role)
│   ├── WorkerShell / BusinessShell / CustomerShell — sidebar nav, session header
│   └── page surfaces (dashboard, lists, detail views, forms)
├── AdminShell
│   ├── sidebar (role-filtered sections), topbar (actor + impersonation banner)
│   └── section pages (queues, tables, editors)
└── ui primitives (shadcn-style on Radix)
    ├── Button, Input, Textarea, Select, Checkbox, Badge, Card
    ├── Dialog, Accordion, Tabs, DropdownMenu (Radix: dialog, accordion, tabs)
    ├── Table, Skeleton, Toast, EmptyState ("Be the first" CTA)
    └── MatchDisclaimer, SampleBadge (isSample labeling), BadgeLadder (L0–L4)
```

## 7. Route-level rules

- Every route that renders matches or suggestions mounts `MatchDisclaimer`.
- Every list with zero rows renders `EmptyState` — never fabricated content.
- Sample data renders `SampleBadge` and is excluded from production (SEED_DEMO_DATA=false).
- Legal routes are noindex-exempt, always linked in footer; `/admin/*` is `noindex` and unlisted.
