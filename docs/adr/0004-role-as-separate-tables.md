# Role is implemented as separate per-type tables, not a single Role column

**Status: accepted.**

ADR-0003 introduced Role as a concept — Vendor, AP Clerk, Approver, Auditor — and described it as "a `Role` field with four values." Implementing ticket #4 (the first Role beyond Vendor to actually need code), we did not add a literal `role` column to a shared `users` table. Instead, `Approver` is its own Prisma model (`id`, `email`, `name`, `doaLevel`), parallel to the existing `Vendor` model, and the session's `role` string is resolved at login time by checking which table the email matches (`src/lib/account-lookup.ts`), Vendor first.

We chose this because Vendor and Approver don't actually share a row shape — Vendor carries `company`, Approver carries `doaLevel`, and neither field means anything on the other. A single `users` table would need both columns nullable per row, which is exactly the kind of "fake DOA Level 0 for Auditor" stretching ADR-0002 and ADR-0003 already rejected once. Keeping each Role as its own table means every column on it is meaningful for every row.

The trade-off: there is no single place that answers "what Roles exist" or "what's this email's Role" without checking each table in turn. `resolveAccountByEmail` is that lookup today, and it grows by one more check each time a new Role (AP Clerk, ticket #6; Auditor, ticket #7) gets its own table. This is worth naming now so a future engineer doesn't go looking for a `role` column on a unified user table that was never built — same spirit as ADR-0002's own exit-condition note.
