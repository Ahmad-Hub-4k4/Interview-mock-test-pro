# CareerPulse Roadmap

Written for a part-time student (about 8-10 hours a week next to university). Dates are estimates, not promises.

## Status legend
- **Built + tested locally**: code exists, automated tests and a local end-to-end run passed (demo AI mode, local Supabase).
- **Not started**: nothing built yet.

## Milestones

| # | Milestone | Status (2026-12-21) | Done when |
|---|---|---|---|
| M0 | Audit + docs | Built | 6 docs in `docs/` |
| M1 | Next.js skeleton, Supabase schema, auth, profile | Built + tested locally | Sign up, log in, edit profile, log out work |
| M2 | CV vs Job Match | Built + tested locally | PDF + DOCX upload, saved CV reuse, result page, free limit blocks 4th match |
| M3 | AI Mock Interview | Built + tested locally | 5 questions, per-answer rubric, final report, history |
| M4 | Application Tracker | Built + tested locally | Add, filter, change status, delete, save from match |
| M5 | Progress Dashboard | Built + tested locally | Stats, bars, status counts, deadlines, next steps |
| M6 | **Connect real services** (you) | Not started | Supabase cloud project + Gemini key + Google login set up; real AI output checked on 5 real CVs |
| M7 | Deploy to Vercel | Not started | Public URL works on phone, login emails point to the live URL |
| M8 | Test with ~20 students | Not started | Notes on where people got stuck; top 5 fixes listed |
| M9 | Fix top issues from testing | Not started | Top 5 fixes done |
| M10 | Decide on Pro + payments (JazzCash / Easypaisa / card) | Not started | Only if testers ask for more usage |

## Suggested order for the next 4 weeks

- **Week 1 (M6):** create the Supabase project, run the SQL, add keys, try real Gemini output with your own CV. Tune prompts if results are weak. Check that the default Gemini model names still exist.
- **Week 2 (M7):** deploy to Vercel, set the env keys there, set Supabase Auth "Site URL" to the Vercel URL, enable Google login.
- **Weeks 3-4 (M8):** give it to 10-20 classmates. Watch 3 of them use it live without helping.

## Later (only after M8 shows people use it)

- Thumbs up/down on AI feedback (quality metric).
- PWA install on Android (manifest + icons), then decide if a native Android app is needed.
- University / career-office version (B2B).
- Dark mode, more roles, voice answers.

## Known risks

- **Gemini cost and limits** on the free plan when many users arrive. Plan limits + burst limit help.
- **AI quality**: skill extraction can miss or invent skills. The score formula makes it explainable but not perfect.
- **Time**: Apna Makan is still your main project. Keep CareerPulse to the milestones above.
