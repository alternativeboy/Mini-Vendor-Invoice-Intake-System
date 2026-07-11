# Mini Vendor Invoice Intake System — Project Brief

Rough outline for handoff to the next agent to implement.

## Goal

A single portfolio project to close the Next.js/React gap in the resume, by simulating the receive-review-approve invoice flow from vendors the way real organizations run it. Focused on the 3 points the JD calls out: **3-way match**, **DOA-based approval**, **audit-ready trail**.

## Core Flow

```
Vendor submits invoice → 3-way match engine → approval chain (per DOA) → approve/reject → audit trail records every event
```

## Modules

### 1. Vendor Portal
- Vendor login page
- Upload invoice (PDF)
- Enter invoice details, referencing a PO number
- View status of their own invoices (submitted / matched / exception / approved / rejected)

### 2. 3-Way Match Engine
- Seed fake data into the system: Purchase Orders (PO) and Goods Receipts (GR)
- Matching logic across PO / GR / Invoice:
  - Do quantities match?
  - Do prices match?
  - Does the difference exceed the configured tolerance? (need to decide the tolerance % and document the rationale in the README)
- Outcome: `matched` or `exception` (with the reason for the mismatch)

### 3. DOA Approval Workflow
- Approval routing based on amount (Delegation of Authority):
  - < 50K → single approval by the department head
  - > 500K → requires 2 levels of approval
  - (need to define the mid-range tiers during implementation)
- Every invoice that passes the 3-way match (or an exception that gets overridden) enters the approval chain
- Approvers only see invoices in their own queue, scoped by role/DOA level

### 4. Immutable Audit Log
- Append-only table — no UPDATE/DELETE at the DB level (enforced via constraint/trigger)
- Logs every event: who / what / when / before / after
- Hash chain: each record stores the hash of the previous record, to prove it hasn't been tampered with retroactively
- This is the project's main differentiator — should be built as solidly as possible

## Tech Stack

- **Next.js full-stack** (App Router, API routes/Server Actions as the backend — no need for a separate service)
- **PostgreSQL** — custom schema design
- **OIDC login** — Microsoft Entra ID (free tier tenant) as the primary choice; if that's blocked, Auth0/Keycloak also works (still counts as OIDC)
- **CI/CD** — GitHub Actions running tests automatically
- **Testing** — Playwright e2e covering 2-3 core flows
- **Deploy** — Vercel (frontend/API) + Postgres on Supabase or Neon

## DB Schema (high-level)

- `vendors` — vendor info, credentials
- `purchase_orders` — seeded POs (PO number, item, qty, price)
- `goods_receipts` — seeded GRs (references PO, quantity actually received)
- `invoices` — invoices submitted by vendors (references PO, PDF file, quantity, price, status)
- `approval_rules` — defines amount thresholds and number of approval levels (DOA table)
- `audit_events` — append-only, hash-chained, records every state change on invoices/approvals

*(Implementation-level column details are left for the next agent to design when writing schema.sql/Prisma schema)*

## Security (built in from the outset)

- Input validation with zod on every endpoint
- Role-based access: vendors only see their own invoices, approvers see invoices per their DOA level
- No secrets committed to the repo (use env vars, `.env` not committed)

## Deliverables alongside the code

1. **README as a design doc** — explain: the reasoning behind the schema design, how the 3-way match tolerance was set and the trade-offs involved, why the audit log must be append-only, what was cut due to time constraints and how it would be built out for real
2. **Log of AI tool usage** — a section in the README describing where Claude Code/Copilot were used and what was reviewed/changed from their output (addresses the "prompt → review → test → security-check loop" the JD emphasizes)
3. Actually deploy to Vercel + Postgres (Supabase/Neon), and link the live demo + repo in the resume/portfolio

## Scope cut (do not build)

- Real SAP integration — mock it as a fake API, and document in the README where the real integration point would be
- OCR/AI invoice reading — cut entirely, or treat as a bonus later if time allows

## Rough Timeline

2-3 weeks (evenings/weekends), focused on getting 3-way match + DOA approval + audit log sharp before expanding anything else

## Repo

- Remote: `https://github.com/alternativeboy/Mini-Vendor-Invoice-Intake-System.git`
- Currently just LICENSE + initial commit — project not yet scaffolded
