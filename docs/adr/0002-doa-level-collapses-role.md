# DOA Level is the only authority concept — no separate Role field

**Status: superseded by ADR-0003.** AP Clerk and Auditor were added as account types with no DOA Level at all — exactly the case this ADR flagged as its own exit condition. See ADR-0003 for the Role concept that replaces the reasoning below. Left in place as the historical record of why Role was omitted at first.

The brief describes approvers being scoped by "role/DOA level" as if these might be two dimensions. We decided they're one: an Approver's DOA Level is both their sign-off authority tier and the thing that scopes their queue. There is no separate `role` field or enum.

This is a deliberate simplification for a project centered on DOA-based approval specifically — adding a distinct Role concept (e.g. department head vs. finance vs. admin) would introduce a second axis of access control with no current requirement driving it. The trade-off: if the system later needs a role that isn't about payment-approval authority (e.g. a read-only auditor view, or an admin who manages DOA thresholds but never approves invoices), DOA Level alone won't express that, and a Role field will need to be introduced retroactively. Flagging this now so a future engineer doesn't assume `role` already exists somewhere and add invoice-approval logic keyed off a field that was never built.
