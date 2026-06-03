# AA Client Portal

The client-facing results window. Magic-link sign-in (client role), RLS-scoped
dashboard via the `client-portal-sync` edge function, and content approve/reject
that writes back to `assets`.

## Stack
Vite + React 18 + TypeScript + Tailwind.

## Local dev
```bash
npm install
cp .env.example .env   # fill in VITE_SUPABASE_ANON_KEY
npm run dev
```

## Prerequisite
A client-role user must exist in `team_members` with a `client_entity_id` mapping
(see Phase 1). Without it the portal logs in but shows no data — by design (RLS).

## Deploy
GitHub Pages via Actions (same as aa-site). Lives at
`https://attractacquisition.github.io/aa-portal/`. Suggested custom domain:
`portal.attractacquisition.co.za` (then set `base` to `'/'`).

Backend: Supabase project `iwkhdqqgfjtpdhcbpftu`.
