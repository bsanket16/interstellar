# An Interstellar Dispatch

React and Vite letter experience. The letter contains text only; the background music still starts after a successful login. The app records only password attempts in Supabase: whether the submitted password was accepted, the successful identity when applicable, and a database-generated timestamp. It never saves the password itself.

## Run locally

The repository's ignored `.env.local` already contains the public Supabase URL and publishable key. Run:

```sh
npm install
npm run dev
```

## Turn on password attempt logging

1. In Vercel, open the project **Settings → Environment Variables**. Add these values for Production and Preview, if they are not already there:

   ```text
   VITE_SUPABASE_URL=https://boxbbjcsufyrtmstrlzs.supabase.co
   VITE_SUPABASE_ANON_KEY=<the publishable key from .env.local>
   ```

2. In the Supabase dashboard, open **SQL Editor**. Paste and run [`supabase/password-attempts.sql`](supabase/password-attempts.sql).
3. Push the app code to the Git branch connected to Vercel, or redeploy the project.
4. In Supabase, open **Table Editor → password_attempts** to see each attempt and its timestamp.

The table allows visitors to insert an attempt but only the Hydrogen identity can read rows through the app. The Supabase dashboard owner can view the table. Public client inserts can be spoofed, so treat them as a lightweight activity record rather than an audit trail.

## Existing password login

The page's password check calls the `auth-access` Supabase Edge Function. If Access says “Could not reach the authentication service,” deploy that function:

```sh
npx supabase login
npx supabase link --project-ref boxbbjcsufyrtmstrlzs
npx supabase functions deploy auth-access
```

Before deploying, create the Hydrogen and Helium users in Supabase **Authentication → Users**, then add their exact email addresses as `HYDROGEN_EMAIL` and `HELIUM_EMAIL` in **Edge Functions → Secrets**. Set each user's `app_metadata.identity` to `Hydrogen` or `Helium` in the SQL Editor. The function needs no database migration or service role secret.

Never put the Supabase service role key, database password, or GitHub token in `.env.local`, Vercel frontend variables, or browser code. Only the URL and publishable key belong in `VITE_` variables.

## Build

```sh
npm run build
```
