# J.A.R.V.I.S.

A voice-first assistant interface with a small, deterministic intent classifier and a Supabase-backed command log.

## Run locally

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env.local` and set `SUPABASE_URL` plus `SUPABASE_SERVICE_ROLE_KEY` (or `SUPABASE_SECRET_KEY`). These are server-only values; never add a `NEXT_PUBLIC_` prefix to the key.
3. Start the app: `npm run dev`
4. Open the local URL in a browser that supports the Web Speech API and grant microphone permission. Typed commands are also supported.

Set the same server-only variables in Vercel Project Settings → Environment Variables, then redeploy.

## Communication bridge

- The browser uses Web Speech API recognition where available, sends the transcript to `POST /api/assistant`, and speaks the JSON `response` with speech synthesis.
- The API accepts `{ "text": "What time is it?", "timeZone": "Asia/Kolkata", "locale": "en-IN" }`. It returns an `intent`, spoken `response`, optional `action`, and the database `timestamp`.
- The intent classifier handles time requests and requests to open an allow-listed web app: YouTube, Gmail, Calendar, Maps, Spotify, Notion, GitHub, or Calculator. It does not execute arbitrary commands or URLs.
- Browser security does not let a website launch local desktop applications. Approved web apps are returned as links for the user to open in a new tab.
- Every accepted request is logged to `public.jarvis_commands`; the database supplies `created_at`. The API uses a server-only Supabase key and never sends it to the browser.

The endpoint currently has no user sign-in or distributed rate limit. Add authentication and production rate limiting before exposing it to untrusted public traffic. The service key bypasses row-level security, so keep it in server-only environment variables.
