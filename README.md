# Meridian AP — Mini Vendor Invoice Intake System

A portfolio project simulating the **receive → review → approve** flow a real
organization runs between its vendors and accounts-payable team: a vendor
submits an invoice, it's automatically checked against what was ordered and
received (**3-way match**), routed through an approval chain sized to the
amount (**Delegation of Authority**), and every state change is written to a
tamper-evident, **append-only audit log**.

**Live demo:** https://sunsuprototype.vercel.app
**Repo:** https://github.com/alternativeboy/Mini-Vendor-Invoice-Intake-System

> The live demo runs in **demo mode**: no sign-in is required — you land as a
> vendor and can switch between every role (vendor, the three DOA-level
> approvers, AP clerk, auditor) from the **"Viewing as"** menu in the top-right.
> Append `?auth=true` to any URL to see the real authentication flow instead.

## Contents

- [What it does](#what-it-does)
- [Tech stack](#tech-stack)
- [Design decisions](#design-decisions)
  - [Schema design](#schema-design)
  - [3-way match & the tolerance value](#3-way-match--the-tolerance-value)
  - [Why the audit log is append-only](#why-the-audit-log-is-append-only)
  - [Roles & Delegation of Authority](#roles--delegation-of-authority)
- [What was cut, and how it would be built for real](#what-was-cut-and-how-it-would-be-built-for-real)
- [Local development](#local-development)
- [Testing & CI](#testing--ci)
- [Deploying](#deploying)
- [Log of AI tool usage](#log-of-ai-tool-usage)

## What it does

| Role | Can do |
| --- | --- |
| **Vendor** | Submit an invoice (PDF + line details) against a purchase order; watch its status (`submitted → matched`/`exception → in_approval → approved`/`rejected`). |
| **Approver** (3 DOA levels) | See only the invoices at or below their DOA level awaiting a decision; approve/reject; **override** an exception into the approval chain. |
| **AP Clerk** | Monitor 3-way-match results across *every* DOA band; **escalate** an exception to the responsible approver (without the authority to clear it). |
| **Auditor** | Read-only view over the entire audit log: search/filter, per-event detail (before/after + hash chain), and **re-verify** that the hash chain hasn't been tampered with. |

The full domain glossary lives in [`CONTEXT.md`](CONTEXT.md); the architecture
decisions behind the trickier calls are in [`docs/adr/`](docs/adr/).

## Tech stack

- **Next.js 16** (App Router, Server Actions, `proxy.ts` middleware) + **React 19** + **TypeScript**
- **PostgreSQL** via **Prisma** ORM
- **Auth.js (NextAuth v5)** — a dev-only credentials provider plus a conditional Microsoft Entra ID (OIDC) provider
- **Tailwind CSS v4**
- **Vitest** (unit) + **Playwright** (e2e), run automatically in **GitHub Actions**
- Deployed on **Vercel**

## Design decisions

### Schema design

The schema mirrors the real documents an AP process reconciles, kept as
separate tables rather than one polymorphic "document" table so each row's
columns are always meaningful:

- **`purchase_orders`** / **`goods_receipts`** — seeded reference data: what was
  *ordered* and what was *received*. A goods receipt is 1:1 with its PO for this
  project's scope (no partial/multi-shipment receipts).
- **`invoices`** — what the vendor is *billing*. Carries its own quantity/price
  (which may differ from both the PO and the GR), the PDF bytes, a `status`
  lifecycle enum, and small denormalized progress fields (`approvalsCompleted`,
  `escalatedAt`) that the workflow keys off.
- **`audit_events`** — the append-only, hash-chained log (see below).
- **`approval_rules`** — the DOA table: each level's amount threshold.
- One table **per role** — `vendors`, `approvers`, `ap_clerks`, `auditors`.
  Vendor and Approver genuinely don't share a shape (an approver has a DOA
  level; a vendor has a company), so a single `users` table would need columns
  that are null for most rows. This is documented in
  [ADR-0004](docs/adr/0004-role-as-separate-tables.md).

**Money is stored as integer cents**, never a float or `Decimal`. Every amount
(`unitPriceCents`, `unitPriceBilledCents`, `maxAmountCents`) is a whole number
of cents, so comparisons and the tolerance math are exact and there's no
`Decimal`-across-the-serialization-boundary hazard between the server and client.

### 3-way match & the tolerance value

On submission, the invoice is compared against its PO (on **price**) and its GR
(on **quantity**). If either differs by more than a **tolerance of 5%**, the
invoice becomes an `exception` with a human-readable reason (e.g. *"Qty billed
exceeds GR by 15.4%"*); otherwise it's `matched` and enters the approval chain
automatically.

**Why 5%, and the trade-off:** the brief deliberately left this value open. 5%
is a common real-world AP tolerance band — tight enough to catch a meaningful
discrepancy (a wrong unit price, a short shipment) while loose enough to absorb
the rounding and partial-shipment noise that would otherwise flag routine
invoices and bury the AP team in false exceptions. The trade-off cuts both
ways: too tight and every invoice needs a human; too loose and real
overbilling slips through into the approval chain. A production system would
make this configurable per vendor or per commodity rather than a single global
constant — the value lives in one place (`MATCH_TOLERANCE_PERCENT`) precisely
so that change is easy. Quantity is checked against the GR (what actually
arrived) and price against the PO (the agreed price); a PO with no GR yet is
treated as its own distinct exception rather than silently comparing against
zero received.

### Why the audit log is append-only

The audit log is the project's core differentiator, and its value depends
entirely on being **trustworthy** — an audit trail you can quietly edit proves
nothing. So it's protected at two layers:

1. **Append-only, enforced at the database.** A Postgres `BEFORE UPDATE`/
   `BEFORE DELETE` trigger `RAISE EXCEPTION`s on any attempt to mutate a row —
   not just application-level discipline, so even a rogue query (or a bug)
   can't rewrite history.
2. **A hash chain.** Each event stores the SHA-256 hash of the previous event
   plus its own canonicalized contents, so any retroactive edit to an earlier
   event would change every hash after it. The auditor's **"Re-verify chain"**
   action walks the whole log, recomputing every hash and checking every link,
   and surfaces exactly where (and how) a chain would be broken.

Two subtleties that took real care: Postgres `jsonb` doesn't preserve object
key order, so hashing uses a **canonical (deep key-sorted) serialization** —
otherwise a hash recomputed from a value read back out of the DB would never
match. And writing an invoice together with its first audit event is wrapped in
a single **`Serializable` transaction with retry**, so a crash can never leave
an invoice with no audit trail.

### Roles & Delegation of Authority

Approval routing is sized to the invoice amount via the seeded `approval_rules`:

| DOA level | Role | Covers | Sign-offs required |
| --- | --- | --- | --- |
| 1 | Department Head | ≤ $50,000 | 1 |
| 2 | Finance Director | $50,000 – $500,000 | 1 |
| 3 | CFO | > $500,000 | 2 (Finance Director, then CFO) |

Only the top tier requires two sequential sign-offs — a literal reading of the
brief's *"> 500K requires 2 levels of approval"*, with the mid tier left at one.
An invoice stays `in_approval` until every required level has signed; a reject
at any level is immediately terminal. The reasoning (and the deliberate
segregation-of-duties simplification) is in
[ADR-0001](docs/adr/0001-exception-override-authority.md) and
[ADR-0006](docs/adr/0006-multi-level-approval-chain.md). The evolution from
"DOA level is the only axis" to a distinct **Role** concept is traced across
[ADR-0002](docs/adr/0002-doa-level-collapses-role.md) and
[ADR-0003](docs/adr/0003-introduce-role-concept.md); the demo-bypass mechanism
is [ADR-0005](docs/adr/0005-demo-bypass-mode.md).

## What was cut, and how it would be built for real

Per the brief, two things were intentionally left out to keep the focus on the
3-way-match / DOA / audit core:

- **ERP / SAP integration — mocked, not built.** Purchase orders and goods
  receipts are seeded fixtures rather than synced from a system of record. In
  production this is where the PO and GR data would come *from*: a scheduled
  pull (or webhook) from SAP/Oracle/NetSuite normalizing their PO and
  goods-receipt records into the `purchase_orders` / `goods_receipts` tables.
  The match engine already treats those tables as its source of truth, so the
  integration point is a clean seam — swap the seed script for a sync job and
  nothing downstream changes.

- **OCR / AI invoice reading — cut entirely.** The vendor types the invoice's
  line details (quantity, unit price, number) by hand and attaches the PDF. A
  real system would extract those fields from the uploaded PDF via an OCR /
  document-AI service (Textract, Document AI, or an LLM with a structured-output
  schema), pre-filling the form for the vendor to confirm. Because submission is
  already a validated Server Action, that would slot in *before* the existing
  Zod validation — the extraction proposes values, the same validation still
  guards what's actually persisted.

## Local development

Requires Docker (for local Postgres) and Node 20+.

```bash
cp .env.example .env
docker compose up -d          # local Postgres on :5433
npm install
npx prisma migrate dev
npm run db:seed
npm run dev                    # http://localhost:3000
```

You land in **demo mode** as the seeded vendor (Maria Santos, Apex Industrial
Supply). Use the **"Viewing as"** menu to switch roles, or add `?auth=true` to
exercise the real dev-login (`AUTH_DEV_LOGIN=1`, non-production only). Seeded
accounts: vendor `maria.santos@example.com`; approvers `jordan.lee@` (L1),
`priya.nair@` (L2), `sam.okafor@` (L3); AP clerk `elena.rodriguez@`; auditor
`noah.williams@` (all `@meridian-ap.example`).

## Testing & CI

```bash
npm run typecheck
npm run lint
npm test        # unit tests (Vitest, real-Postgres-backed for DB logic)
npm run e2e     # end-to-end tests (Playwright)
```

Every push runs the full suite in **GitHub Actions** against a fresh Postgres
service container: typecheck → lint → migrate → seed → unit tests → build →
Playwright e2e. The e2e suite covers the core flows end-to-end — submit → match
(and the exception path), the DOA approval queue (approve / reject / override,
plus the two-level chain), AP-clerk escalation, and the auditor's search /
detail / re-verify — so a regression in any of the headline behaviours fails CI.

## Deploying

The project is linked to Vercel (`alternativeboys-projects/sunsu_prototype`) and
auto-deploys on push. Two things a fresh production environment needs:

1. **A hosted Postgres** (Supabase / Neon). Set `DATABASE_URL` in the Vercel
   project's Production environment, then run `npx prisma migrate deploy` and
   `npm run db:seed` against it once.
2. **Real auth (optional).** `AUTH_DEV_LOGIN` is intentionally *not* set in
   Production — the demo-bypass mode makes the app explorable without it. To
   enable genuine sign-in, register a Microsoft Entra ID app and set
   `AUTH_MICROSOFT_ENTRA_ID_ID` / `_SECRET` / `_ISSUER`.

## Log of AI tool usage

This project was built end-to-end with **Claude Code** (Anthropic's agentic
CLI) driving a disciplined *prompt → review → test → commit* loop, not
one-shot generation. What that looked like in practice:

- **Domain-first, then code.** The glossary (`CONTEXT.md`) and the architecture
  decision records (`docs/adr/`) were written *before* the code they justify,
  and challenged as the work went — e.g. the "is DOA level the same thing as
  role?" question that produced ADR-0002 → ADR-0003.
- **Vertical slices as tickets.** Work was broken into tracer-bullet GitHub
  issues (#1–#8), each a complete path through schema → logic → UI → tests, and
  implemented one at a time.
- **TDD at the seams that matter.** The pure, high-value logic was written
  test-first: the 3-way-match calculator, the DOA-chain resolver, the
  hash-chain verifier (against deliberately-tampered fixtures), and the
  role-authorization guard. AI-generated tests were reviewed for whether they
  asserted the *right* behaviour, not just green.
- **Two-axis review on every change.** Each ticket's diff was reviewed on a
  **Standards** axis (code smells) and a **Spec** axis (does it do what the
  issue asked?) before commit. Real findings caught and fixed *before* merge
  included: a non-atomic invoice+audit write, a `Date` that canonicalized to
  `{}` in the hash, a stale-read race on the approval counter, and a
  server-side authorization gap where "AP clerk can't approve" was only
  enforced in the UI.
- **What was reviewed / changed from AI output.** Bleeding-edge dependency
  versions were pinned back to known-stable majors after checking release
  histories (TypeScript 6 over 7, ESLint 9 over 10, Prisma 6 over 7); several
  subtle correctness issues the model's first pass missed — Postgres `jsonb`
  key-order breaking the hash, a `startsWith` route-guard prefix bug, a
  redirect/Set-Cookie race in the e2e sign-out — were found through testing and
  corrected. The human-in-the-loop decisions (the 5% tolerance, the DOA tier
  structure, storing PDFs in Postgres vs. blob storage, making the demo public)
  were surfaced as explicit choices rather than assumed.

See the commit history and the linked pull requests (#9–#17) for the full
prompt-review-test trail on each ticket.
