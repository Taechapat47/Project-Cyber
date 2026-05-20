# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Source of Truth

**`SYSTEM_ARCHITECTURE.md` is the canonical architecture document for this project.** Read it before making non-trivial changes, and update it whenever you change routing, auth, security model, encryption, the data store, Supabase schema, or add/remove components. The Change Log table at the bottom should get a new row for any meaningful change.

The root `README.md` is the unmodified Vite template — ignore it.

## Commands

- `npm run dev` — start Vite dev server
- `npm run build` — `tsc -b` then `vite build`
- `npm run lint` — ESLint over the repo
- `npm run preview` — preview built bundle
- `npm run migrate:passwords` — one-off Node script (`migrate_passwords.cjs`) that SHA-256-hashes any plaintext passwords in the Supabase `users` table. Requires `SUPABASE_URL` and `SUPABASE_SERVICE_KEY` env vars (service key — not the anon key the app uses).

No test runner is configured.

## Environment

`.env` must define `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (consumed by `src/lib/supabase.ts`).

## Architecture — what spans multiple files

This is a Pandemic Hospital web app whose primary purpose is to demo a layered client-side cyber-security model. The security pieces are entwined across `lib/` and the page components, so changes in one usually require changes elsewhere.

**Auth is custom, not Supabase Auth.** `Login.tsx` queries the `users` table directly by email + password. Session is just a `User` object in `localStorage` under key `cyber_auth`, written by `store.login()` and read by `store.getCurrentUser()`. `App.tsx` reads this on mount and gates protected routes. There is no token, no expiry. Anything that needs "current user" goes through `store`, not Supabase.

**Two data stores coexist and they are not interchangeable:**
- **Supabase** (`lib/supabase.ts`) holds `users`, `doctors`, `patients` — used by `Login`, `Register`, and `Records`.
- **localStorage** (`lib/store.ts`) holds `cyber_users` (seeded defaults), `cyber_data` (Vault entries), `cyber_auth` (session), `cyber_audit` (audit log). Used by `Vault`, `TopSecret`, `AuditLogViewer`, and all `store.logAction()` callers.

Don't migrate one to the other without updating every consumer.

**Bell-LaPadula access control lives in `lib/security.ts`** and is the single source of truth for clearance rules. Levels 1–4 (Public / Internal / Confidential / Top Secret) map to Patient / Nurse / Doctor / Director. Key functions: `canReadData(user, asset)` enforces "no read up" + an RLS exception (Level-1 user can read a Level-3 asset iff `asset.ownerId === user.id`), and `autoClassifyData(content)` keyword-matches text to assign a level. Register-time clearance is assigned by **email prefix on `@pdm.co.th`** (`director` → 4, `dr.`/`doctor` → 3, `nurse` → 2, default → 2; non-`@pdm.co.th` → 1). Change these rules in one place.

**MFA + encryption gate Level-3+ reads.** `MfaAuthenticator.tsx` uses `lib/totp.ts` (TOTP simulation, 6-digit, 30s window, grace period for previous window). After MFA passes, the user enters a Master Password which `lib/crypto.ts` feeds into PBKDF2 (100k iters, SHA-256) → AES-GCM key to decrypt. Encrypted blob format is `Base64(salt[16] || iv[12] || ciphertext)`. `Vault.tsx` writes encrypted Level-3/4 data; `Records.tsx` and `TopSecret.tsx` read it back. Don't change the blob layout without migrating existing localStorage data.

**Audit logging is load-bearing for the demo.** Every sensitive action calls `store.logAction(userId, action, targetId)`. When adding a new sensitive path (view, decrypt, MFA attempt, login, etc.), add a matching `logAction` call — `AuditLogViewer.tsx` (Director-only `/audit-log`) is how the demo is observed. The existing action strings (`LOGIN`, `LOGIN_FAILED`, `MFA_VERIFIED`, `MFA_FAILED`, `DECRYPT_RECORD`, `ATTEMPT_VIEW_TOP_SECRET`, `DECRYPTED_TOP_SECRET`, `VIEW_DOCTOR`, `VIEW_PATIENT`, `SAVE_DATA`, `REGISTER`, `LOGOUT`) are referenced in the viewer — keep them stable.

**Routing and route-gating are both in `App.tsx`.** Protected routes redirect to `/` when `user === null`; `/top-secret` and `/audit-log` additionally render an Access Denied panel when `user.clearanceLevel < 4`. `Records.tsx` is reused for two routes via a `viewType` prop (`"doctor" | "patient"`). When adding a route, register it in `App.tsx` and add the nav link (with level gating) in `components/Header/Header.tsx`.

**Field-level RBAC lives inside `Records.tsx`** (Nurse sees a reduced column set; Doctor+ sees everything; detail modal shows a 🔒 placeholder for hidden fields). It is not enforced server-side — Supabase RLS is not configured — so any new sensitive field needs the same client-side gating treatment.

## Conventions specific to this repo

- UI strings and inline docs are mixed Thai/English. Match the surrounding language rather than normalizing.
- Theme is light-only; design tokens are CSS custom properties in `src/index.css` (`--accent-*`, `--hosp-*`, `.badge-public/internal/confidential/restricted`). Use these tokens instead of hardcoded colors.
- `src/App.css` is leftover Vite-template CSS and is not used — don't add styles there.
- Password storage: the migration script (`migrate_passwords.cjs`) SHA-256-hashes legacy plaintext passwords in Supabase. The login flow in `Login.tsx` is what determines whether comparison is against plaintext or hash — check it before changing the password column format.
