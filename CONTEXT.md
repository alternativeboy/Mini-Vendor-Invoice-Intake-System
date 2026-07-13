# Mini Vendor Invoice Intake System

Simulates the receive-review-approve invoice flow a real organization runs between vendors and accounts payable: a vendor submits an invoice, it's checked against what was ordered and received, then routed through an approval chain sized to the amount involved.

## Language

**Vendor**:
An external party that supplies goods/services and submits Invoices against a Purchase Order.
_Avoid_: Supplier (use Vendor consistently — the brief and DB schema both say vendor)

**Purchase Order (PO)**:
A record seeded into the system representing what was ordered — item, quantity, price. The anchor that an Invoice and a Goods Receipt are both matched against.
_Avoid_: Order (too generic — PO is specifically the buy-side commitment)

**Goods Receipt (GR)**:
A record seeded into the system representing what was actually received against a PO — may differ in quantity from what the PO specified.
_Avoid_: Delivery, receipt (without "Goods" prefix)

**Invoice**:
A request for payment submitted by a Vendor, referencing a PO. Carries its own quantity and price, which may differ from both the PO and the GR.

**3-Way Match**:
The automated comparison of PO, GR, and Invoice on quantity and price. Produces exactly one outcome: `matched` (differences within tolerance) or `exception` (differences exceed tolerance, with a recorded reason).
_Avoid_: Reconciliation (too broad — 3-Way Match is this specific PO/GR/Invoice comparison)

**Exception**:
The 3-Way Match outcome when quantity or price differences exceed the configured tolerance. An Exception blocks entry to the Approval Chain until it is Overridden. Distinct from Rejected — Exception is a match-engine result; Rejected is an approval-chain decision.

**Override**:
The act of clearing an Exception so the Invoice can proceed into the Approval Chain despite the mismatch. Only an Approver — never a separate Role (see Escalation) — can Override, and only one whose DOA Level is at or above the level required for that invoice's amount (same queue-scope rule as Approver). Recorded as its own Audit Event (distinct from the eventual approve/reject decision).

**Escalation**:
The act of an AP Clerk flagging an Exception to the Approver holding the DOA Level required for that invoice's amount. Escalation does not clear the Exception and does not change Invoice Status — it only routes attention to whoever has the authority to Override. Recorded as its own Audit Event.
_Avoid_: Override (Escalation carries no clearing authority; only an Approver can Override)

**Role**:
The account type governing what a user can see and do: Vendor, AP Clerk, Approver, or Auditor. Every user has exactly one Role. Only the Approver Role additionally carries a DOA Level.

**DOA Level**:
An Approver's delegated sign-off authority tier (Approver-only — see Role). Each Approver has one DOA Level; an Invoice's amount determines the minimum DOA Level required to approve it. DOA Level governs an Approver's queue scope and Override/approve/reject authority; it says nothing about non-Approver Roles, whose access is governed by Role alone.

**Approver**:
The Role held by a user with a DOA Level, who can Override Exceptions and approve/reject Invoices within their queue (invoices at or below their DOA Level that haven't yet been decided by them).

**AP Clerk**:
The Role responsible for monitoring 3-Way Match results across all DOA bands — not scoped to any one amount range. Can Escalate an Exception to the responsible Approver but cannot Override it themselves.

**Auditor**:
The Role with read-only access to the Audit Trail across all Invoices and all DOA bands. Cannot Override, Escalate, approve, or reject.

**Approval Chain**:
The ordered sequence of Approver sign-offs an Invoice must pass through, lowest DOA Level first, determined by its amount's tier: the low and mid tiers need a single sign-off, the top (highest-amount) tier needs two sequential sign-offs — the level below it, then it (see ADR-0006). The Invoice stays `in_approval` until every level has signed; a Reject at any level is immediately terminal (`rejected`), and later levels are never consulted. Canonical term — the brief's "approval workflow" and "approval routing" refer to the same thing.
_Avoid_: Approval workflow, approval routing

**Invoice Status**:
The vendor-visible lifecycle field on an Invoice: `submitted → matched → in_approval → approved` (happy path), with `exception` possible after `submitted` (before `matched`) and `rejected` possible after `in_approval`. `in_approval` is a distinct status — it is not folded into `matched`, so a vendor can tell "passed matching" apart from "still waiting on a human."

**Audit Event**:
An immutable, append-only record of a single state change (submit, match, exception, override, approve, reject) — who, what, when, before/after. The unit of the Hash Chain.

**Hash Chain**:
The tamper-evidence mechanism where each Audit Event stores the hash of the previous event, proving the sequence hasn't been altered retroactively.
