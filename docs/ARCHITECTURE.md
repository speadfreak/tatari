# TATARI — Architecture

Modular monolith on Next.js 16 (App Router) with TypeScript strict mode, organized by feature rather than by layer. One deployable, one database, adapter seams where third parties will eventually plug in.

## 1. System diagram

```mermaid
flowchart TB
    subgraph Client["Browser — mobile-first, low-bandwidth"]
        UI["React UI — Tailwind v4 tokens + shadcn-style components"]
        I18N["i18n context provider — EN/AM via locale cookie"]
        MOTION["Framer Motion + Lenis — respects prefers-reduced-motion and Save-Data"]
    end

    subgraph Next["Next.js 16 — modular monolith"]
        PAGES["App Router pages — / , /app/* , /admin/*"]
        ACTIONS["Server actions — src/actions"]
        API["API routes — /api/v1/leads , /api/ai/chat , /api/health"]
        AUTH["Auth + RBAC helpers — scrypt, DB sessions"]
        MATCH["Matching engine — rule-based MatchingStrategy"]
        subgraph ADPT["Adapters — interface today, provider later"]
            AIA["AI adapter — AI_PROVIDER=none default"]
            MSG["Email/SMS adapter — OTP not connected"]
            STO["Storage adapter — private bucket for ID docs"]
            PAY["PaymentProvider — Telebirr/Chapa stubs"]
        end
    end

    DB[("PostgreSQL — Neon/Supabase via Prisma 6")]

    UI --> PAGES
    UI --> API
    PAGES --> ACTIONS
    ACTIONS --> AUTH
    ACTIONS --> MATCH
    ACTIONS --> DB
    API --> AUTH
    API --> DB
    ACTIONS --> ADPT
    API --> ADPT
    STO --> DB
```

## 2. Key flow — customer books a professional

```mermaid
sequenceDiagram
    actor C as Customer
    participant App as Next.js — server actions
    participant DB as PostgreSQL via Prisma
    actor W as Professional — Worker

    C->>App: Submit service request (category, sub-city, schedule, budget)
    App->>DB: Create ServiceRequest — REQUESTED
    App-->>C: Confirmation + suitability disclaimer
    W->>App: Submit Quotation — price and timeline
    App->>DB: Save Quotation; ServiceRequest → QUOTED
    App-->>C: New quotation notification
    C->>App: Accept quotation
    App->>DB: ServiceRequest → ACCEPTED; Booking created and scheduled
    App-->>W: Booking notification
    Note over C,W: Work performed offline; payment settled directly — optionally recorded, labeled unconfirmed by provider
    W->>App: Mark work completed
    App->>DB: ServiceRequest → IN_PROGRESS → COMPLETED after counterparty confirms
    C->>App: Confirm completion and leave Review
    App->>DB: Review saved — permitted only after the confirmed booking
    App-->>W: Review notification; reputation updated
```

No simulated payment exists anywhere in this flow: money moves off-platform until a verified PaymentProvider is connected.

## 3. Folder structure

```
src/
  app/                    # App Router: marketing routes (static), /app/* role shells, /admin/*
                          # plus route handlers under app/api/
  components/
    ui/                   # shadcn-style primitives on Radix (accordion, dialog, tabs, button…)
    site/                 # site chrome: navbar, footer, back-to-top, AI launcher, cookie banner
    app/                  # role shells and app surfaces (worker, business, customer)
    admin/                # admin panel components
  lib/                    # auth, i18n dictionaries (en.ts, am.ts), db client, matching,
                          # payment/AI/email/storage adapters, rate limiting, validation
  actions/                # server actions grouped by feature (auth, jobs, requests, admin…)
prisma/
  schema.prisma           # all 29 models and enums
docs/                     # this documentation set
```

## 4. Rendering strategy

| Surface | Rendering | Rationale |
|---|---|---|
| Marketing pages (`/`, `/workers`, `/business`, `/services`, `/about`, `/pricing`, `/trust`, `/partners`, `/contact`, `/help`, `/stories`, legal) | Static by default | Fast on low-bandwidth connections; safe to cache |
| `/browse` | Dynamic where personalized (tabs, filters) | Reads live job/profile data |
| `/app/worker`, `/app/business`, `/app/customer` | Dynamic, session-gated | Per-user data; no caching |
| `/admin/*` | Dynamic, role-gated | Live queues and audit data |
| API routes | Node runtime | Prisma, scrypt, and adapter code are server-only |

## 5. Client stack

- **i18n:** custom lightweight provider (React context + locale cookie), dictionaries in `src/lib/i18n/en.ts` and `am.ts`; switcher in the navbar; admin UI English-first with key Amharic labels.
- **Motion:** Framer Motion for transitions, Lenis for smooth scrolling; both disable themselves under `prefers-reduced-motion` and `Save-Data`.
- **Design:** dark smoky theme (bg `#0B0D0C`, gold `#E8A317`) plus light paper theme (`#FAF7F0`) with a toggle; tibeb-inspired SVG dividers; self-hosted Space Grotesk, Inter, Noto Sans Ethiopic.

## 6. Data layer

Prisma 6 over managed PostgreSQL (Neon/Supabase/Vercel Postgres). Schema lives in `prisma/schema.prisma`; first setup uses `npx prisma db push` + `npm run db:seed`, with migrations adopted later. See `DATABASE_SCHEMA.md` for the model map, enums, indexing, and the no-fake-data seed policy.

## 7. Known limitations (documented, not hidden)

1. **In-memory rate limiting** is per-instance; horizontal scaling requires Redis or similar (planned).
2. **Server actions are not a public API**; external integrations use only the documented REST endpoints.
3. **Rule-based matching and AI** — retrieval over help articles/FAQs until an LLM provider key is set; global kill switch available.
4. **Payments are stubs** until merchant + regulatory verification; manual recording stays labeled.
5. **Phone OTP is designed but disconnected** until an SMS provider is verified.
6. **Single Postgres instance**; no read replicas or queues yet — cron/notification fan-out is future work.

## 8. Planned evolution

1. Adopt Prisma migrations once the schema stabilizes.
2. Add Redis-backed rate limiting and background jobs (notifications, digests).
3. Swap adapter stubs for verified providers behind the existing interfaces.
4. Extract hot paths (matching, search) into services only if scale demands it — the modular monolith stays the default.
5. PWA: expand the minimal production-only service worker toward offline-tolerant field use.
