# Tatari — Exact Access & Usage Guide

Everything below is verified behavior, not intentions. Keep this file updated
whenever a route or flow changes.

Designed & developed by Joseph James.

## 1. The admin panel — the ONLY way in

`/admin` is a **genuine 404** to everyone (scanners, crawlers, curious users).
There is no link to it anywhere on the public site. The single way in:

1. Type the secret address exactly (the `#` part matters — it never reaches
   the server as a normal path):

   ```
   https://tatari-gold.vercel.app/#jj2727/admin
   ```

2. An invisible watcher posts the fragment to the server privately. If it
   matches, the browser is silently redirected into the admin login.
3. Log in with the Super Admin account (seeded): `admin` +
   the password from `ADMIN_PASSWORD` (default `admin_password` — change it).
4. The gate cookie lasts **12 hours**; after that, re-type the secret address.

Notes:
- Wrong fragment → absolutely nothing happens (the endpoint 404s silently).
- The built-in default fragment is `jj2727/admin`. Because this repository is
  public, set `ADMIN_GATE_HASH` in Vercel → Settings → Environment Variables
  to a private value and use `/#<that value>/admin` instead.
- `/admin` without the gate cookie is a real 404 — not a redirect, no hint.

## 2. Dashboards — one address for every role

**`/dashboard` always works.** It never 404s. It checks who you are and sends
you to the right workspace:

| Who | Where `/dashboard` sends them |
| --- | --- |
| Super Admin / Admin | `/admin` (only if the gate was unlocked — see §1) |
| Employer (organization owner) | `/app/business` |
| Customer | `/app/customer` |
| Worker / Agent | `/app/worker` |
| Not signed in | `/login?next=dashboard` → back to `/dashboard` after login |

You can also bookmark the direct workspace: `/app/business`, `/app/customer`,
`/app/worker`.

## 3. How the two dashboards look — so you never confuse them

| | User workspace ("My Tatari") | Admin console |
| --- | --- | --- |
| Chrome | warm, theme-following (light/dark/OLED) | **always-dark command center**, in every theme |
| Header | Tatari logo + workspace title | shield icon + **TATARI ADMIN** + gold "Admin panel" pill |
| Permanent strip | none | "Staff area — every action here is audit-logged." |
| Identity | your name + role chip (Worker/Employer/Customer/Agent) | your name + role with a shield icon |
| Links | back to the public site | "View public site" + "My dashboard" |
| Footer | none | "Tatari Admin · v0.1 · audit-logged" |

If you ever see the dark console with the audit strip, you are in the admin
panel. Anything warm and light is a user workspace.

## 4. Logging in

- Public login: `/login` — username, email or phone all work.
- The `next` hint is honored: `/login?next=dashboard` returns you to
  `/dashboard`, `?next=admin` sends admins to `/admin` (non-admins land in
  their own workspace — no leak).
- Wrong password → clear message; Caps Lock friendly copy; show/hide
  password toggle.
- Sessions last 30 days (httpOnly cookie).

## 5. Worker contact privacy (new consent system)

- Default for every worker: **contact is OFF** — no contact section appears
  on their public profile at all.
- Worker chooses in **My dashboard → Settings → "Who can contact you?"**:
  1. Off — nobody (default)
  2. In-app messages only — no number ever shared
  3. Call requests — each one arrives in **Notifications**, the worker
     decides "Share my number" / "Decline" / "Block & report"
  4. After a confirmed booking — number visible only to customers with a
     confirmed booking or hire
- Raw phone numbers are **never public** anywhere on the site. Sharing
  exposes the number to that one requester only.
- Every contact request, decision and block is written to the admin audit log.
- Workers' own phone in Settings is visible only to themselves.

## 6. Feeds stay current

- Every feed has a visible **Refresh** button (no pull-to-refresh — it
  fights the browser).
- Returning to the app (tab/app back to foreground) auto-refreshes the feed,
  throttled to at most once per 30 s.

## 7. Quick reference

| You want | You go |
| --- | --- |
| Public site | `https://tatari-gold.vercel.app/` |
| Your dashboard | `https://tatari-gold.vercel.app/dashboard` |
| Admin (secret) | `https://tatari-gold.vercel.app/#jj2727/admin` |
| Admin (direct, after unlock) | `https://tatari-gold.vercel.app/admin` |
| Worker profile example | `https://tatari-gold.vercel.app/workers/<username>` |
| Health check | `https://tatari-gold.vercel.app/api/health` |
