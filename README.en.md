# Cormyr Chronicle Atlas

🌐 **Leia em / Read in / Leer en:** [Português (Brasil)](README.md) · [English](README.en.md) · [Español](README.es.md)

Official website of the **Cormyr (Forgotten Realms)** RPG campaign, bringing together the realm's public archive ([atlas.cormyr.com.br](https://atlas.cormyr.com.br/cormyr/index.html)), the newspaper **A Folha Sem Selo** (`/jornal`), and the **Players' Council** (`/auth` → `/firebase-access`).

- **Production site:** https://atlas.cormyr.com.br/cormyr/index.html
- **Hosting and backend:** Firebase App Hosting ([`apphosting.yaml`](apphosting.yaml)), Firebase Auth (Email/Password + Google Sign-In), Cloud Firestore, and Cloud Storage.
- **Main branch:** `main` (automatic deployment via Firebase App Hosting).

---

## Architecture and Folder Structure

| Path | Responsibility |
| --- | --- |
| `public/cormyr/` | Static public archive (HTML, CSS, JS, 11 regions, 173 houses, the Harptos calendar, and soundtrack) |
| `public/spy-portraits/`, `public/maps/`, `public/assets/`, `public/battle/`, `public/newspaper/` | Optimized media for the Council, military units, maps, and engravings |
| `src/routes/` | TanStack Start routes (`/auth`, `/firebase-access`, `/jornal`, `/reset-password`) and server-side APIs (`/api/firebase-*`, `/api/public/*`) |
| `src/lib/firebase/admin.server.ts` | Shared Firebase Admin SDK singleton (Auth, Firestore, and Storage) |
| `src/lib/firebase-workspace/` | Operational adapter for the Council on Firestore (immutable table cache, filtered overlays, records, and economy) |
| `src/lib/` | Pure game-rule engines (Noble Houses, Prosperity, Missives, Temporal Hub, Espionage, Newspaper, Battle) |
| `src/components/` | Council interface (Players, Narrator, and Editor-in-Chief), with per-tab code splitting |
| `firebase/` | Production rules (`firestore.rules`, `storage.rules` — deny-all for the Client SDK), `firestore.indexes.json`, and emulator configuration |
| `src/server/firebase/` | Server-side Firebase services used by the app, with their contract unit tests |
| `scripts/firebase/` | Operational CLIs, diagnostics and emulator tooling |
| `docs/` | Living documentation for operations, deployment, and Google Sign-In (see [`docs/README.md`](docs/README.md)) |
| `drizzle/` | Historical SQL migrations used by the CI contract regression suite |
| `.github/workflows/` | Essential CI workflows (`validate.yml`, `build-check.yml`) and operational monitoring |

**Stack:** React 19, TypeScript, TanStack Start + Nitro (`node-server`), Vite, Tailwind CSS, Firebase Admin SDK, Firebase Auth Web SDK (lazy-loaded for Google Sign-In), and Vitest.

---

## Local Development

Requirements: **Node.js 22+** and **Bun 1.3.3** (used in CI).

~~~bash
# Install dependencies (versioned lockfile: bun.lock + package-lock.json)
bun install --frozen-lockfile

# Development server
bun run dev
~~~

### Validation Before Opening a PR

~~~bash
# Production build (generates src/routeTree.gen.ts)
bun run build

# Type checking
bunx tsc --noEmit

# Public repository privacy gate
node scripts/verify-public-repo.mjs

# Unit tests (scripts + Vitest)
node --test scripts/*.test.mjs
node --test scripts/firebase/*.test.mjs
node --test src/server/firebase/*.test.mjs
bun run test
~~~

---

## Firebase Publishing and Operations

1. Create a branch from `main` and open a Pull Request.
2. Wait for the **Validate** workflow to pass before merging.
3. On merge to `main`, **Firebase App Hosting** compiles (`npm run build`) and deploys the new revision automatically using [`apphosting.yaml`](apphosting.yaml).
4. **Google Sign-In:** See the full walkthrough for Firebase Console and self-service linking in [`docs/firebase/GOOGLE-LOGIN-2026-11-20.md`](docs/firebase/GOOGLE-LOGIN-2026-11-20.md).

> **Migration history (2024–2026):** Legacy batch logs, disposable migration workflows, and documents from the Lovable/Supabase period have been fully preserved in the Git tag `archive/pre-cleanup-2026-11-26`.

---

## Public Repository Security

This repository is **public**. Never commit:
- Secrets, service-account JSON keys, or real `.env` files (use App Hosting secrets via `firebase apphosting:secrets:set`).
- Players' private emails, passwords, missives, private character sheets, or Narrator-only material.
- Consult [`AGENTS.md`](AGENTS.md) before changing access rules, the Temporal Hub, the Houses' economy, or the Newspaper.

### Fan Content Notice

Cormyr Chronicle Atlas is an unofficial fan project, not endorsed by Wizards of the Coast. *Forgotten Realms* and related materials belong to their respective owners.

---

**Documentation maintenance:** When updating the project's README, update the Portuguese, English, and Spanish versions together.
