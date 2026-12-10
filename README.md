# J.A.R.V.I.S.

A voice-first personal assistant with a polished sign-in experience, secure Supabase Auth sessions, a locally trained Natural Naive Bayes intent classifier, and a per-user Supabase command log.

## Local development

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` plus `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from your Supabase project. Older projects can use `NEXT_PUBLIC_SUPABASE_ANON_KEY` instead. Optionally set `NEXT_PUBLIC_SITE_URL` to the canonical public origin; it defaults to `https://jarvis-al-two.vercel.app`. These are public client keys; **never put a service-role or secret key in a `NEXT_PUBLIC_` variable**.
3. In Supabase → Authentication → URL Configuration, set the local Site URL to `http://localhost:3000` and add `http://localhost:3000/auth/callback` to the allowed redirect URLs. Ensure email sign-up is enabled. If email confirmation is enabled, users will need to confirm before signing in.
4. Start the app with `npm run dev`, open `http://localhost:3000`, and create an account or sign in. Microphone input requires a supported browser and permission. Voice recognition stays active until you tap the microphone again or select **Stop**; typed commands are also available.

## Authentication and data security

- `/` is the public landing and sign-in/sign-up page. Authenticated users are redirected to `/assistant`.
- `/assistant` verifies the current user on the server. The Supabase SSR proxy refreshes the cookie-backed access token, and the assistant API independently verifies the user with Supabase Auth before processing a command.
- `POST /api/assistant` accepts `{ "text": "What time is it?", "timeZone": "Asia/Kolkata", "locale": "en-IN" }`. It returns the intent, model confidence, response, optional approved action, and log timestamp. Commands are limited to 500 characters.
- Command inserts use the authenticated user's session and the `jarvis_commands` table's row-level security policy. A service-role key is not needed by this application and is never sent to the browser.
- Apply `supabase/migrations/20261210135909_create_jarvis_commands.sql` to a new Supabase project before using the assistant. The migration enables RLS and limits command inserts and reads to the owning user.
- The classifier supports time, approved web-app launches, help, and a safe fallback. The API formats time with `Intl.DateTimeFormat` using the request's locale and time zone. Approved apps open at fixed HTTPS destinations in a new tab; a launch link remains available if the browser blocks a popup. Responses are spoken with the browser's `window.speechSynthesis`. It does not run arbitrary shell commands or URLs, and browser security prevents websites from launching native desktop apps.

## Tests and checks

```sh
npm test
npm run typecheck
npm run build
```

## Search indexing

The public landing page has a canonical URL, Open Graph metadata, `robots.txt`, and `sitemap.xml`. Keep `NEXT_PUBLIC_SITE_URL` set to the active public domain. After the domain is attached in Vercel, verify it in Google Search Console and submit `https://YOUR_PUBLIC_DOMAIN/sitemap.xml`; indexing and search ranking are controlled by Google and are not immediate guarantees.

## Vercel deployment

`vercel.json` declares the Next.js framework. Import this repository into a **Next.js** Vercel project, then set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or the legacy anon-key variable) for Production and any Preview/Development targets that need them. No privileged Supabase key is required for the app.

In Supabase → Authentication → URL Configuration, set the Site URL to the production app origin and add the production callback URL, `https://YOUR_DEPLOYMENT_HOST/auth/callback`, to the allowed redirect URLs. Add the exact preview callback URLs too if email confirmation is used on preview deployments. Without the redirect allow-list entry, Supabase will reject signup confirmation redirects.

The API uses the Node.js 22 runtime and a 10-second maximum duration. Vercel builds the app with `npm run build`. If an existing Vercel project points at another repository or framework, use a matching Next.js project rather than overwriting that application. Authenticated endpoints should also receive appropriate rate limiting before a large public launch.
