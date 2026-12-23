# CareerPulse (web app)

Next.js 16 + TypeScript + Tailwind CSS 4 + Supabase + Gemini.
Docs: [`../docs`](../docs) (start with `CAREERPULSE_ARCHITECTURE.md`).

## 1. Run it on your computer

Needs Node.js 20.9 or newer.

```bash
cd web
npm install
cp .env.example .env.local     # then fill in the values (step 2)
npm run dev                    # open http://localhost:3000
```

Without `GEMINI_API_KEY` the app opens, but CV Match and Interview show an "AI is not set up" error. The app never shows made-up results.
Without the Supabase values the landing page works, but login does not.

## 2. Set up Supabase (one time, about 10 minutes)

1. Create a free project at https://supabase.com (region: closest to Pakistan, e.g. Mumbai or Singapore).
2. **SQL Editor** → paste all of `supabase/migrations/0001_init.sql` → **Run**. This creates the tables, RLS policies and the private `cvs` bucket. Then do the same with `0002_grants_and_ownership.sql`, which lets logged-in users use the tables, and with `0003_cv_review.sql`, which CV Match needs to save reviewed CV details. Run each file only once.
3. **Project Settings → API** (or the **Connect** button): copy the Project URL and the **publishable** key into `.env.local`:
   ```
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
   ```
   Never put the `service_role` / secret key in this app.
4. **Authentication → URL Configuration**: Site URL = `http://localhost:3000` for now (your Vercel URL later). Add `http://localhost:3000/auth/callback` and `https://<your-vercel-url>/auth/callback` to Redirect URLs.
5. Optional, Google login: **Authentication → Providers → Google**. You need a Google Cloud OAuth client ID/secret; follow the steps shown on that Supabase page.
6. Email confirmation is on by default in Supabase cloud: new users must click the email link before logging in.

## 3. Add Gemini

1. Get a key at https://aistudio.google.com/apikey.
2. Put it in `.env.local` as `GEMINI_API_KEY=...` (no `NEXT_PUBLIC_` prefix, so it stays on the server).
3. If you always see "The AI service could not be reached", check the terminal. If it says `unavailable`, the model names may have changed: set `GEMINI_MODEL=<a current model name>`.

## 4. Deploy to Vercel

1. Import the GitHub repo in Vercel, set **Root Directory = `web`**.
2. Add the same env variables in Vercel → Settings → Environment Variables (plus `NEXT_PUBLIC_SITE_URL=https://<your-url>`).
3. Update the Supabase Site URL / Redirect URLs to the Vercel URL.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / run it |
| `npm run lint` | ESLint |
| `npm run typecheck` | Generates route types, then TypeScript check |
| `npm test` | Unit tests and the two-user permission test (Vitest). They use fake AI and a local database, never your live project |
| `npm run benchmark` | Measures CV Match with the real Gemini and 12 invented CVs. Starts only after the labels are approved. See `tests/benchmark/` |

## Local Supabase (optional, needs Docker)

`npx supabase start` runs Supabase on your computer and applies the migrations automatically.
It prints a local URL and publishable key to put in `.env.local`. `npx supabase stop` stops it.

## Admin

Make a tester Pro: in the SQL Editor run
`update public.profiles set plan = 'pro' where id = '<user id>';`
