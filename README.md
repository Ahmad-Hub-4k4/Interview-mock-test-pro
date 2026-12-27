# Interview Mock Test Pro / CareerPulse

AI tools that help students and job seekers prepare for interviews. The repository holds two versions of the idea:

| Version | Stack | Where | Status |
|---|---|---|---|
| Interview Mock Test Pro | Python, Streamlit, Google Gemini | `app.py` | Prototype |
| CareerPulse | Next.js, TypeScript, Supabase, Google Gemini | `web/`, added in [PR #1](https://github.com/Ahmad-Hub-4k4/Interview-mock-test-pro/pull/1) | In development, not deployed |

## Problem it solves

Students often apply for jobs without knowing how well their CV fits the role, and practise interviews without useful feedback. This project gives them role-based questions and a structured review of each answer. CareerPulse adds CV matching and application tracking.

## Interview Mock Test Pro (Streamlit)

### Features

- Generates one interview question for a chosen role, difficulty and category (technical, HR or mixed)
- Shows the skills being tested and a short hint
- Reviews the written answer: score out of 10, strengths, mistakes, suggestions and a sample answer
- Tries backup Gemini models if the first one fails
- Light and dark themes

### Limitations

- Attempts are not saved after the session ends
- The Past Attempts and Performance pages are placeholders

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

Never commit your API key.

### Test it

The tests open every page and check the theme and API key status. They do not call Gemini.

```bash
pip install pytest
pytest -q tests
```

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
- Run the CareerPulse tests on GitHub too, not only the Streamlit ones
