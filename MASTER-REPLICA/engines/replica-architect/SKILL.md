---
name: replica-architect
description: Engine — plans stack, schema, API, and build order for a multi-screen reconstruction from the recon map. Boring managed defaults, real SQL with indexes and access rules, routes mapped to flows, thin vertical slice first. Used before stage 7 of the MASTER REPLICA pipeline.
---

# Engine: replica-architect — architecture planning

Reads `.replica/plan/screen-inventory.md` + `features.csv` + inferred data
model. Writes `.replica/plan/architecture.md` (+ schema SQL). If there is no
recon, stop — planning from memory of what an app does is how half of it
gets missed.

## Step 1 — The stack

Use the user's existing stack when they have one (matching its conventions
is part of fidelity). Otherwise default to boring, managed, cheap-at-zero-
users tech — one line of why per choice:

| layer | default | swap for |
|---|---|---|
| web app | Next.js (App Router) + TypeScript | Remix, SvelteKit, Rails |
| styling | Tailwind, tokens from replica-design | CSS modules |
| mobile | Expo (React Native) | SwiftUI, Kotlin |
| database | Postgres (Supabase/Neon) | PlanetScale, SQLite (Turso) |
| ORM | Drizzle or Prisma | raw SQL |
| auth | Supabase Auth or Auth.js | Clerk |
| payments | Stripe Checkout + Billing | Lemon Squeezy, Paddle |
| email | Resend or Postmark | SES |
| files | Supabase Storage or Cloudflare R2 | S3 |
| hosting | Vercel | Netlify, Fly, Render |

One database. No microservices. The reconstruction needs the reference's
features, not its architecture.

## Step 2 — The schema

Turn the inferred data model into SQL. Per table: uuid PK + created_at/
updated_at; an owner column on everything user-owned; foreign keys with a
decided `on delete` rule; indexes on every FK and every filtered/sorted
column; enums or checks for status fields; `timestamptz` in UTC; money as
integer cents + currency column; access rules (RLS or one authorization
check per query — write which).

Then the hard constraints the recon found: two guests booking the same slot
is an exclusion constraint, not a UI problem.

Confidence gating: only `high`-confidence entities become schema; `medium`
become clearly-marked provisional tables; `guess` stay out and surface as
approval-gate questions.

## Step 3 — The API

Routes mapped to flows: `method path | what it does | who can call it |
input | output | flow`, plus webhooks in/out and background jobs with
schedules. Official public APIs with the user's own keys only — never the
reference's private endpoints, even if visible in a browser
(`core/security.md`).

## Step 4 — The parts that bite

One line each where it applies: time zones & DST, idempotency (webhooks
arrive twice), race conditions, rate limits, file size limits, search,
realtime, offline, email deliverability, multi-tenancy, GDPR deletion.

## Step 5 — Build order

1. **Vertical slice** — core loop end to end, ugly: sign up, do the one
   thing, see the result. Proves the stack.
2. Must-haves from `features.csv`, by area.
3. Should-haves, then could-haves.

Each milestone lists its S-IDs, tables, and routes.

## Output

`plan/architecture.md`, schema SQL (first migration), summary: stack in one
line, table count, route count, three riskiest parts. Next: replica-design
then replica-build.
