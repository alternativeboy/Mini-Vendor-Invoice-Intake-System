# Meridian AP — Mini Vendor Invoice Intake System

Live deployment: https://sunsuprototype.vercel.app

> The login flow on the live URL will fail until `DATABASE_URL` is replaced
> with a real Supabase/Neon connection string in the Vercel project's
> environment variables — see [Deploying](#deploying) below. This is a known,
> intentional gap (see ticket #1), not a bug.

## Local development

Requires Docker (for local Postgres) and Node 20+.

```bash
cp .env.example .env
docker compose up -d
npm install
npx prisma migrate dev
npm run db:seed
npm run dev
```

Visit http://localhost:3000, and sign in with the seeded vendor email
`maria.santos@example.com` via the dev-only Credentials login (see
`AUTH_DEV_LOGIN` in `.env.example` — this path is disabled whenever
`NODE_ENV=production`).

## Testing

```bash
npm run typecheck
npm run lint
npm test        # unit tests (Vitest)
npm run e2e     # end-to-end tests (Playwright)
```

## Deploying

The project is linked to Vercel (`alternativeboys-projects/sunsu_prototype`).
To make the live login flow actually work:

1. Provision a Postgres instance (Supabase or Neon).
2. `vercel env rm DATABASE_URL production` then `vercel env add DATABASE_URL production` with the real connection string.
3. Redeploy: `vercel deploy --prod`.

`AUTH_DEV_LOGIN` is intentionally **not** set in the Production environment —
only Preview and Development. Production sign-in requires a real OIDC
provider (Microsoft Entra ID / Auth0 / Keycloak) — set
`AUTH_MICROSOFT_ENTRA_ID_ID`, `AUTH_MICROSOFT_ENTRA_ID_SECRET`, and
`AUTH_MICROSOFT_ENTRA_ID_ISSUER` once that's registered.

See `PROJECT_BRIEF.md`, `CONTEXT.md`, and `docs/adr/` for the fuller project
brief, domain glossary, and architecture decisions.
