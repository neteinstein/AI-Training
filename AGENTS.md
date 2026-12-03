<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Database changes

The repository must always be able to rebuild the database from scratch (see TECH.md, "Schema
and rebuilding from scratch"). Whenever the database changes:

- Write the change as a new migration in `supabase/migrations`. Never change a migration that
  has already been applied, and never change the hosted database by hand (dashboard, SQL
  editor, `execute_sql`): what is not in a migration is lost when the database is rebuilt.
- In the same change, regenerate `supabase/schema.sql` (`npm run db:schema`) and
  `src/lib/supabase/database.types.ts` (`npm run db:types`) from a freshly reset local database
  (`npm run db:reset`). Without Docker, take both files from the failing CI run's
  `database-schema` and `database-types` artifacts.
- Update TECH.md ("Database and access rules") and `supabase/seed.sql` when what they describe
  changed.

## Building trainings

- Before planning or building any training course or training materials, always ask how long the training is. Trainings are normally 4 to 8 hours.
- Then build the materials consolidated to that length: one agenda, deck, facilitator notes and handouts that fit the stated hours, not a multi-week series.

## Competitor research

- Only courses held in Portugal, or online in European Portuguese. Never add Brazilian courses.
