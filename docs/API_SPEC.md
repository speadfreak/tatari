# TATARI — API Specification

## 1. Conventions

- **Server actions** (`src/actions`) handle all mutations from the app UI (auth, jobs, applications, requests, bookings, reviews, admin operations). They are not a public API and carry session + RBAC + Zod checks.
- **REST endpoints** exist for public/external or infrastructure needs only. Base path for future public APIs: `/api/v1`.
- **Auth:** DB-backed session cookie (`httpOnly`, `Secure`, `SameSite=Lax`). No bearer tokens in v1. Admin identity comes from the same session; role checks happen server-side.
- **Validation:** every payload is Zod-validated server-side; unknown fields are stripped, not trusted.
- **IDs:** Prisma cuid strings. **Times:** ISO-8601 UTC. **Money:** integer minor units + currency code.

## 2. Error shape

All non-2xx responses use one shape:

```json
{
  "error": {
    "code": "RATE_LIMITED",
    "message": "Too many requests. Try again later.",
    "details": { "retryAfterSeconds": 600 }
  }
}
```

| Code | HTTP | Meaning |
|---|---|---|
| VALIDATION_ERROR | 400 | Zod failed; `details` lists field issues |
| UNAUTHENTICATED | 401 | No/invalid session |
| FORBIDDEN | 403 | Session valid, role/ownership check failed |
| NOT_FOUND | 404 | Resource missing or hidden |
| CONFLICT | 409 | Illegal state transition (e.g., review without completed booking) |
| RATE_LIMITED | 429 | Rate limit exceeded |
| SERVER_ERROR | 500 | Unexpected; logged, generic message out |

## 3. Live endpoints

### 3.1 `GET /api/health`

Public. Used by Vercel/uptime checks after deployment.

```json
{ "status": "ok", "db": "ok", "time": "2025-01-01T00:00:00.000Z" }
```

`db` reflects a lightweight `prisma.$queryRaw` ping; on failure returns 503 with `db: "error"`.

### 3.2 `POST /api/v1/leads`

Public. Creates a `LeadInquiry` from `/contact`, `/partners`, and the waitlist.

Request body (Zod):

```json
{
  "type": "CONTACT | PARTNER | WAITLIST",
  "name": "string (1..80)",
  "email": "string email (optional if phone given)",
  "phone": "string (optional if email given)",
  "message": "string (10..2000)",
  "locale": "en | am"
}
```

- `201` → `{ "ok": true }` (no data echoed back).
- Rate limit: 5 requests / hour / IP (in-memory, per-instance).
- Email **or** phone required; honeypot field silently accepted-and-dropped for bots.

### 3.3 `POST /api/ai/chat`

Public but rate-limited. Rule-based retrieval over `HelpArticle` + `Faq` until an LLM provider is configured (`AI_PROVIDER=none` default; global kill switch in settings).

Request: `{ "messages": [{ "role": "user", "content": "string (≤1000 chars)" }] }`

Response: `{ "reply": "string", "sources": [{ "type": "faq" | "help", "id": "...", "title": "..." }], "aiGenerated": true, "escalated": false }`

- Always labeled AI-generated in the UI; `escalated: true` includes a prefilled support-ticket suggestion instead of an answer.
- Rate limit: 20 requests / hour / IP+session; kill switch returns 503 with code `AI_DISABLED`.

### 3.4 Auth via actions

`/api/auth` is intentionally absent: login, register, logout are server actions (`src/actions/auth`) with rate limiting and audit logging. Session cookie flags: `httpOnly`, `Secure`, `SameSite=Lax`; rotation on login and privilege change.

## 4. Rate limits (in-memory, per-instance)

| Surface | Limit |
|---|---|
| `/api/v1/leads` | 5 / hour / IP |
| `/api/ai/chat` | 20 / hour / IP+session |
| Login attempts | Exponential backoff per identifier+IP; failures audit-logged |
| Registration | 5 / hour / IP |

Documented limitation: counters reset on server restart and are not shared across instances; Redis-backed limiting is the planned replacement (see `ARCHITECTURE.md`).

## 5. Planned endpoints (documented now, built when dependencies are verified)

| Endpoint | Purpose | Blocking dependency |
|---|---|---|
| `POST /api/webhooks/payments/{provider}` | Telebirr/Chapa webhooks: `verifyWebhook` signature check → booking/payment state | Owner verification of merchant + regulatory requirements |
| `POST /api/v1/otp/request`, `POST /api/v1/otp/verify` | Phone verification for L1 badge and OTP login | Verified SMS provider |
| `POST /api/v1/uploads` | Presigned uploads to the private storage bucket (ID docs, portfolio photos) | Storage adapter finalization |
| `GET /api/v1/taxonomy` | Public read of categories/subcategories/skills (JSON for partners/apps) | Post-launch |
| `GET /api/v1/health/deep` | Extended checks (migrations state, provider pings) | Post-launch |

Planned endpoints follow the same error shape, auth model, and rate-limit registry; they are not stubbed in UI anywhere — no dead buttons.

## 6. Versioning & compatibility

- Breaking changes to public endpoints bump the path (`/api/v2/...`) with the previous version kept for one release cycle.
- Server actions are internal; their signatures may change freely between releases since only this codebase calls them.
- All response payloads exclude secrets, password fields, session tokens, and internal notes on verifications.
