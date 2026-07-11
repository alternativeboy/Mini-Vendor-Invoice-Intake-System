# Introduce a Role concept — supersedes ADR-0002

**Status: accepted. Supersedes ADR-0002.**

ADR-0002 collapsed Role into DOA Level because, at the time, every account in the system was either a Vendor or a DOA-level Approver — one axis was enough. That stopped being true once AP Clerk and Auditor entered the picture: neither holds a DOA Level, but both need real access boundaries (AP Clerk can see every band and Escalate; Auditor can read everything and act on nothing). DOA Level has no value that represents "no approval authority at all," so it can't express either of these.

We're adding a `Role` field with four values — Vendor, AP Clerk, Approver, Auditor — and keeping DOA Level as a property that only exists on the Approver Role. This is the retroactive introduction ADR-0002 explicitly anticipated: rather than stretching DOA Level to cover non-approval accounts (e.g. a fake "DOA Level 0" for Auditor), Role is the honest second axis. The trade-off ADR-0002 accepted — an extra field with no driving requirement — is now paid off by the requirement actually showing up.
