Project: multi-tenant eFootball club platform. Spec in docs/SPEC.md.
Stack: Next.js (App Router, TypeScript), Tailwind, Supabase (Postgres, Auth, RLS, Storage).
Rules:
- Every club-owned table has tenant_id NOT NULL and RLS enabled.
- Never trust tenant_id from the client; derive it from the subdomain and membership.
- Result colors are fixed globally; team/community/brand colors come from the database.
- Store times in UTC, display in the tenant time zone.
- Stats are computed from match_players, never typed manually.
- Write a test for every RLS policy. Run lint and tests before finishing.

Design references are in docs/design/<screen>/ (screen.png and code.html).
Match the layout and styling, but rebuild with our React components,
Tailwind and theme variables. Replace hard-coded colors, club names and
team names with data and CSS variables (--brand, team/community colors).