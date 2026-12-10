# J.A.R.V.I.S.

A voice-first assistant interface with a locally trained Natural Naive Bayes intent classifier and a Supabase-backed command log.

## Run locally

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env.local` and set `SUPABASE_URL` plus `SUPABASE_SERVICE_ROLE_KEY` (or `SUPABASE_SECRET_KEY`). These are server-only values; never add a `NEXT_PUBLIC_` prefix to the key.
3. Start the app: `npm run dev`
4. Open it in a browser that supports the Web Speech API and grant microphone permission. Typed commands are also supported.

## Vercel

`vercel.json` selects the Next.js framework. The API runs on the Node.js 22 runtime with a 10-second maximum duration. Connect this repository as a Next.js Vercel project, set the server-only Supabase variables in Project Settings → Environment Variables for the required targets, and redeploy. If an existing Vercel project points at another repository or framework, use a matching project for this repository rather than overwriting that app. The local NLP model requires no third-party API key.

## Communication bridge

- The browser uses Web Speech API recognition where available, sends the transcript to `POST /api/assistant`, and speaks the JSON `response` with speech synthesis.
- The API accepts `{ "text": "What time is it?", "timeZone": "Asia/Kolkata", "locale": "en-IN" }`. It returns an `intent`, normalized model `confidence`, spoken `response`, optional `action`, and the database `timestamp`.
- The back end trains Natural's Naive Bayes classifier on example phrases for time, app-launch, help, and out-of-scope intents. A confidence threshold sends uncertain input to a fallback response.
- App launches are restricted to YouTube, Gmail, Calendar, Maps, Spotify, Notion, GitHub, or Calculator. The classifier never executes arbitrary commands or URLs. Browser security prevents a website from launching local desktop applications; approved web apps are returned as links to open in a new tab.
- Accepted requests are logged to `public.jarvis_commands`; the database supplies `created_at`. The API uses a server-only Supabase key and never sends it to the browser.

The endpoint currently has no user sign-in or distributed rate limit. Add authentication and production rate limiting before exposing it to untrusted public traffic. The service key bypasses row-level security, so keep it in server-only environment variables.
