# TATARI — Database Schema

PostgreSQL via Prisma 6; schema at `prisma/schema.prisma` (29 models, 8 enums). First setup: `npx prisma db push` + `npm run db:seed`; migrations adopted later.

## 1. Entity map

| Model | Purpose | Key fields | Relationships |
|---|---|---|---|
| User | Any account; role discriminator | username, email, phone, passwordHash, salt, role | 1→ Session, Profile variants |
| Session | DB-backed sessions | token hash, userId, expiresAt, forcedChange | → User |
| WorkerProfile | Worker's Work Passport | headline, bio, categoryId, subcityId, dayRate, availability, isPublic | → User, Category, Subcity |
| EmployerOrganization | Company account | name, industry, size, verification state | → OrganizationMember |
| OrganizationMember | Org membership | userId, orgId, role (owner/…) | → User, EmployerOrganization |
| CustomerProfile | Household booker | displayName, defaultSubcityId | → User |
| Category | Top taxonomy (15, EN/AM) | nameEn, nameAm, slug, icon | → Subcategory, Skill |
| Subcategory | Second taxonomy level | nameEn, nameAm, slug | → Category |
| Skill | Normalized skill tags | nameEn, nameAm, categoryId | → WorkerSkill |
| WorkerSkill | Worker↔skill edge | workerId, skillId, level, years | → WorkerProfile, Skill |
| Job | Employer job posting | title, description, type, status, payMin/Max, subcityId, ownerId | → EmployerOrganization, Category, Application[] |
| Application | Worker↔job pipeline | jobId, workerId, status, coverNote | → Job, WorkerProfile |
| ServiceRequest | Customer's service need | customerId, categoryId, subcityId, status, schedule | → Quotation[], Booking |
| Quotation | Pro's price offer | requestId, workerId, price, timeline, note | → ServiceRequest |
| Booking | Confirmed engagement | requestId, quotationId, scheduledAt, status | → Review |
| Review | Post-transaction rating | bookingId, authorId, rating, body | → Booking |
| VerificationRequest | Ladder submissions | userId, type, status, docRef, reviewerNote | → User |
| SkillsCheck | Level-3 evidence | workerId, method, result, reviewerId | → WorkerProfile |
| Report | Abuse reports on listings | reporterId, targetType, targetId, reason, status | → polymorphic target |
| Notification | In-app notifications | userId, type, payloadJson, readAt | → User |
| Thread | Conversation container | participantIds | → Message[] |
| Message | Chat message | threadId, senderId, body, readAt | → Thread |
| LeadInquiry | Contact/partner/waitlist | name, contact, type, message, status | standalone |
| HelpArticle | Help center content | slug, titleEn/Am, bodyEn/Am | used by AI retrieval |
| Faq | FAQ entries | questionEn/Am, answerEn/Am, order | used by AI retrieval |
| Story | Worker stories (real only) | titleEn/Am, bodyEn/Am, workerId | → WorkerProfile |
| AuditLog | Sensitive-action trail | actorId, action, targetType, targetId, metaJson, ip | → User |
| PlatformSetting | Fees + config | key, value, updatedBy | history via AuditLog |
| FeatureFlag | Feature toggles | key, enabled, description | checked server-side |

## 2. Enum reference

| Enum | Values |
|---|---|
| UserRole | SUPER_ADMIN, ADMIN, MODERATOR, VERIFIER, SUPPORT, FINANCE, CONTENT_EDITOR, SEO_MANAGER, AGENT, WORKER, EMPLOYER_OWNER, CUSTOMER |
| JobStatus | DRAFT, PUBLISHED, PAUSED, CLOSED, FLAGGED |
| JobType | PERMANENT, TEMPORARY, DAILY, CONTRACT, SEASONAL, PART_TIME, PROJECT |
| ApplicationStatus | APPLIED, SHORTLISTED, INTERVIEWING, SKILLS_TESTED, OFFERED, HIRED, REJECTED, WITHDRAWN |
| RequestStatus | REQUESTED, QUOTED, ACCEPTED, IN_PROGRESS, COMPLETED, DISPUTED, CANCELLED |
| VerificationType | IDENTITY, SKILL, EMPLOYER, AGENT |
| VerificationStatus | PENDING, APPROVED, REJECTED |
| SkillCheckMethod | PRACTICAL_TRIAL, SCENARIO_QUIZ, PORTFOLIO_REFERENCE |

## 3. Indexing strategy

- **Uniqueness:** `User.username`, `User.email`, `User.phone` unique; `Session.tokenHash` unique; `PlatformSetting.key` unique; `FeatureFlag.key` unique.
- **Hot query paths:** `Job(status, subcityId, categoryId)` composite; `Application(jobId, status)` and `(workerId, status)`; `ServiceRequest(customerId, status)`; `VerificationRequest(status, type)`; `Report(status)`; `Message(threadId, createdAt)`; `AuditLog(createdAt)` plus `(targetType, targetId)`; `WorkerSkill(workerId, skillId)` unique composite.
- **Foreign keys** indexed on all relations by default in the schema.
- **Search:** `pg_trgm` GIN indexes planned on `Job.title/description`, `WorkerProfile.headline/bio`, and taxonomy names — EN and AM stored side by side, so trigram search serves both languages; Amharic homoglyph folding (ሀ/ኀ/ሃ) is a planned refinement measured against real queries.

## 4. Soft delete and sample-data marking

- Destructive deletes on user-facing content use `deletedAt` timestamps; all queries filter nulls; moderation can restore.
- Every seedable model carries `isSample` (boolean, default false). Demo rows are `isSample: true`, visually labeled "Sample", and excluded from stats, search, and match pools unless demo mode is on.
- No faked timestamps; sample rows keep true creation times.

## 5. No-fake-data policy

The production seed contains **only**:

1. Taxonomy: 15 categories with EN/AM names (Construction and building / ግንባታ … General labor and temporary staffing / አጠቃላይ ሥራ እና ጊዜያዊ ሠራተኛ) with subcategories and skills.
2. Locations: the 11 Addis Ababa sub-cities (Addis Ketema, Akaky Kaliti, Arada, Bole, Gullele, Kirkos, Kolfe Keranio, Lideta, Nifas Silk-Lafto, Yeka, Lemi Kura).
3. Settings: fees and platform defaults in `PlatformSetting`; feature flags.
4. The first Super Admin from `ADMIN_USERNAME` / `ADMIN_PASSWORD` env vars.

Nothing else — no demo workers, jobs, reviews, or stories in production. Demo content exists only behind `SEED_DEMO_DATA=true` in staging/demo environments, clearly labeled. Empty production tables render honest "Be the first" states — never fabricated rows.

## 6. Integrity rules enforced at the application layer

- Reviews require a confirmed `Booking` in COMPLETED state — enforced in the server action, not just UI.
- Status transitions (Application, RequestStatus, JobStatus) validate allowed next states in `src/actions`.
- Verification decisions, fee/role changes, impersonation → `AuditLog`.
- `isSample` rows can never be attached to real users' pipelines (applications, bookings, reviews).
