# CareerPulse UI / UX

## Principles

- **Mobile-first.** Most students will open it on a phone. Every page was checked at 360 px wide (no sideways scrolling) and at 1280 px.
- **One main action per screen.** Big dark button for the main action, outlined button for the second one.
- **Show progress.** Every AI button shows a loading text ("Analyzing your CV... about 15 seconds"). Errors appear in a red box under the form.
- **Honest UI.** Demo mode, AI uncertainty and "payments not live yet" are said plainly.

## Pages

| Page | URL | Purpose |
|---|---|---|
| Landing | `/` | What it is, 4 steps, "Get started free" |
| Login / Sign up | `/login` | Google button + email form (toggle login/sign-up) |
| Dashboard | `/dashboard` | Next steps, 4 stat cards, score bars, status counts, deadlines |
| CV Match | `/match` | Upload/reuse CV + job form, past matches list |
| Match result | `/match/[id]` | Score, matched/missing skill chips, tips, "Practise interview", "Save to tracker" |
| Interview | `/interview` | Start form (role, difficulty, type), history |
| Interview session | `/interview/[id]` | Current question + answer box, feedback cards, final report |
| Tracker | `/tracker` | Add form, status filter chips, list with status dropdown + delete |
| Profile | `/profile` | Details form, plan usage, delete all data |

## Text wireframes (phone)

```
DASHBOARD                         MATCH RESULT                    INTERVIEW SESSION
┌──────────────────────┐          ┌──────────────────────┐        ┌──────────────────────┐
│ CareerPulse  Log out │          │ ← All matches        │        │ Web Developer        │
│ [Dash][CV][Int][Tr]→ │          │ Junior Web Developer │        │ Technical · 2 of 5   │
├──────────────────────┤          │ Acme · 21 Dec 2026   │        │┌────────────────────┐│
│ Welcome, Ali         │          │┌────────────────────┐│        ││ Question 3 of 5    ││
│┌ Next steps ────────┐│          ││   Match score      ││        ││ How would you...?  ││
││ → Practise Docker  ││          ││     (57/100)       ││        ││ ▸ Show hint        ││
││ → 1 deadline       ││          ││ [Practise interview]│       ││ [ answer box     ] ││
│└────────────────────┘│          ││ [ Save to tracker ]││        ││ [Submit answer]    ││
│ [57] [57] [36] [2]   │          │└────────────────────┘│        │└────────────────────┘│
│ Match history ▇▇▇▁   │          │ Matched: (React)(SQL)│        │ Feedback             │
│ Interview trend ▇▇▁  │          │ Missing: (Docker)    │        │ Q1 ... (72)          │
│ Status 1 0 1 0 0     │          │ Tips: 1. ... 2. ...  │        │ Rel 4/5 Acc 3/5 ...  │
│ Deadlines ...        │          └──────────────────────┘        └──────────────────────┘
└──────────────────────┘
```

On phones the nav is one row that scrolls sideways. On desktop it sits on the right of the header, and cards go into 2-4 columns.

## Design options (pick one; Option A is applied now)

All colours live in one `@theme` block in `web/src/app/globals.css`, so switching is a 6-line change.

### Option A: Navy Professional (applied)
- Navy `#17213D` text and buttons, blue accent `#2155E8`, light grey-blue page `#F4F6FC` (taken from the old `app.py` light theme).
- Feel: trustworthy, LinkedIn/bank-like. Safe for a career product.
- Downside: looks like many other SaaS apps.

### Option B: Green Pakistan
- Deep green `#0B3D2E` buttons, accent `#16A34A`, warm off-white page `#F7F8F3`.
- Feel: local identity, fresh and hopeful.
- Downside: green is also used for "success" states, so scores need different colours (e.g. blue for high scores).

### Option C: Student Friendly (violet)
- Ink `#1E1B4B`, violet accent `#7C3AED`, very light lavender page `#F7F5FF`, slightly rounder cards (`rounded-2xl`).
- Feel: modern, young, edtech style (good for university students).
- Downside: less "corporate", may feel less serious to job seekers with experience.

Recommendation: keep **A** for the first user tests; it is the most neutral. Try **C** if testers say it feels boring.

## Not done yet (UI)

- Dark mode (the old app had it; removed to keep V1 small).
- Toast notifications, skeleton loaders (a simple "Loading..." text is used).
- Accessibility audit beyond labels, focus outlines and colour contrast of the main palette.
