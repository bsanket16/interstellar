# An Interstellar Dispatch

The letter is text only. The background track plays after the locally checked access password is accepted.

## Simple Supabase password-attempt log

The browser sends each submitted password value, its success or failure, and the database timestamp directly to the `password_attempts` table. No Supabase Functions, CLI, or Auth users are used.

1. The Vercel project needs `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. If those two values are already set, nothing else is needed in Vercel.
2. In Supabase, open **SQL Editor**, paste the contents of [`supabase/password-attempts.sql`](supabase/password-attempts.sql), and run it.
3. Push the app code to the Git branch connected to Vercel, or redeploy the project.
4. In Supabase, open **Table Editor → password_attempts** to see the timestamp, entered value, and success result.

The expected access password is set in `src/services/auth.ts`. Since this is a browser app, anyone can inspect the deployed JavaScript and find it. The attempted value is also stored in the database as requested. Public inserts can be spoofed; this is a lightweight log, not an audit trail.

## Run locally

```sh
npm install
npm run dev
```

## Build

```sh
npm run build
```
