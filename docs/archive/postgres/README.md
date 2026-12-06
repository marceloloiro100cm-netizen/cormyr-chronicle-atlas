# Archived PostgreSQL (Supabase) SQL

These files are the SQL migrations and drafts from the Supabase era. The
Supabase backend was retired on 2026-12-02; the live database is Firestore.

They are kept for two reasons:

- **History:** they document how the espionage, gallery and public-read
  rules were designed, and they are the source the Firestore rules and
  server functions were migrated from.
- **Contract tests:** several tests under `src/test/espionage-*`,
  `src/test/house-gallery-private.test.ts` and
  `src/test/public-data-homologation.test.ts`, plus
  `scripts/verify-public-repo.mjs`, still read them to assert that privacy
  rules were preserved.

Nothing here runs in production. Do not add new SQL: new data rules belong
in `firebase/*.rules` and in the server functions under `scripts/firebase/`.
