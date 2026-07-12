# Demo bypass mode: a cookie-based persona switcher, not a NextAuth provider

**Status: accepted.**

The portfolio demo needs to be explorable with zero setup — a recruiter clicking the live Vercel link shouldn't need credentials, and should be able to preview all five Roles (Vendor, Approver at three DOA Levels, AP Clerk, Auditor) instantly. At the same time, the project's actual point is demonstrating a real auth-gated app, so a `?auth=true` URL flag forces the genuine sign-in flow (dev-login or Entra ID) on demand.

We deliberately kept this **outside** Auth.js/NextAuth rather than adding a "demo" Credentials provider. A NextAuth provider that runs in production and mints a session for an arbitrary caller — even a supposedly closed one — is exactly the shape of thing a security reviewer would flag first, regardless of how it's gated. Instead:

- A plain, app-owned cookie (`demo_persona_id`) tracks the active persona, resolved against a fixed, in-code roster (`src/lib/demo-personas.ts`) — never a free-text credential.
- `getCurrentViewer()` (`src/lib/current-viewer.ts`) is the single lookup every page/action uses: it prefers a real Auth.js session if one exists, and only falls back to the cookie otherwise.
- `?auth=true` changes exactly one thing at the proxy layer: if there's no real session, force a redirect to `/login` instead of allowing the cookie fallback. It has no other effect — once a real session exists, or once bypass is allowed, rendering and actions don't re-check the query string.
- Signing out of a real session clears only that session; `getCurrentViewer()` then falls back to the cookie automatically, so the visitor lands back in demo mode rather than at a dead-end sign-in wall.

The trade-off: this is a second, parallel "who's looking at this" mechanism alongside Auth.js, and a future engineer touching auth needs to know both exist. We accepted that because the alternative — teaching NextAuth itself about a demo mode — would make the real auth path (the thing tickets #1–#4 actually built) harder to reason about, for the sake of a feature that only exists so a portfolio reader doesn't have to type an email address.

AP Clerk and Auditor are included in the persona roster even though tickets #6/#7 haven't built their real pages yet (AP Clerk gets a placeholder; Auditor reuses the existing shared `/audit` page) — see `docs/adr/0004-role-as-separate-tables.md` for why each Role still doesn't share a row/table.
