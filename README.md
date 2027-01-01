# Interview Mock Test Pro / CareerPulse

AI tools that help students and job seekers prepare for interviews. The repository holds two versions of the idea:

| Version | Stack | Where | Status |
|---|---|---|---|
| Interview Mock Test Pro | Python, Streamlit, Google Gemini | `app.py` | Working app |
| CareerPulse | Next.js, TypeScript, Supabase, Google Gemini | `web/`, added in [PR #1](https://github.com/Ahmad-Hub-4k4/Interview-mock-test-pro/pull/1) | In development, not deployed |

## Problem it solves

Students often apply for jobs without knowing how well their CV fits the role, and practise interviews without useful feedback. This project gives them role-based questions and a structured review of each answer. CareerPulse adds CV matching and application tracking.

## Interview Mock Test Pro (Streamlit)

### Features

- Pick a job role, level, question type and 3 or 5 questions
- Every job role has its own chair, and a row of chairs shows how far you are
- One question at a time, with the skills tested and a hint
- Each answer gets a score out of 10, plus relevance, clarity and structure
- Strengths, mistakes, tips, and your answer next to a better answer
- Progress page with your average, best score and a chart
- Tries a backup Gemini model if the first one is busy
- Light and dark themes

Progress is kept until you refresh the page. There is no database.

### Files

| File | What it does |
|---|---|
| `app.py` | The screens (Home, Practice, Progress, Settings) |
| `interview_ai.py` | Talks to Gemini: makes questions and reviews answers |
| `art.py` | The drawings: chairs, the interview room and the logo |
| `style.css` | The design |
| `.streamlit/config.toml` | Base colours and a hidden Streamlit toolbar |
| `tests/test_app.py` | Tests that run without Gemini |

### Run it

You need Python 3 and a [Gemini API key](https://aistudio.google.com/apikey).

```bash
git clone https://github.com/Ahmad-Hub-4k4/Interview-mock-test-pro.git
cd Interview-mock-test-pro
pip install -r requirements.txt
```

Create `.streamlit/secrets.toml` (already ignored by Git) and add your key:

```toml
GEMINI_API_KEY = "your-key-here"
```

Then start the app:

```bash
streamlit run app.py
```

Run the tests with `pip install pytest` and then `pytest -q tests`.

### Put it online for free

1. Sign in to [Streamlit Community Cloud](https://share.streamlit.io) with GitHub.
2. Create an app from this repository, with `app.py` as the main file.
3. In Advanced settings, paste `GEMINI_API_KEY = "your-key-here"` into Secrets.

Never commit your API key.

## CareerPulse (Next.js)

A rebuild of the prototype as a full-stack web app, aimed at students in Pakistan.

### Features

- **CV and job match:** upload a PDF or DOCX CV, paste a job description, and see matched and missing skills. The score is calculated in code, not taken from the AI
- **AI mock interview:** five questions with a review of each answer and a final report
- **Application tracker:** save jobs and update their status
- **Dashboard:** progress, deadlines and suggested next steps
- **Accounts:** Supabase Auth, with Row Level Security so users can only read their own data

### Quality checks

The project has ESLint, TypeScript checks and a Vitest suite. The tests include a permission test that checks one user cannot reach another user's data. They use a fake AI and a local database.

Known bugs and untested areas are listed openly in `docs/BUG_AUDIT.md`. Setup steps are in `web/README.md`. Both files are part of PR #1.

## Future improvements

- Deploy CareerPulse and test it with students
- Add password reset and full account deletion
- Add automated checks on GitHub
