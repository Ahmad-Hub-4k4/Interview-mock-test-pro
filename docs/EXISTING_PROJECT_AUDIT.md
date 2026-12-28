# Existing Project Audit: Interview Mock Test Pro

Audited on 2026-12-21, commit `a4432c4` (branch `main`).

## What exists

| File | What it is |
|---|---|
| `app.py` (~730 lines) | Streamlit app. About 80% of the file is CSS and layout markup. |
| `requirements.txt` | `streamlit`, `google-genai` (no versions pinned) |
| `.devcontainer/` | GitHub Codespaces config |
| `README.md` | Short run instructions |

## What works

- **Gemini connection** (`get_client`): reads `GEMINI_API_KEY` from env or Streamlit secrets. Key is not in the repo. Good.
- **Model fallback loop**: tries `gemini-3.6-flash`, then `gemini-3.5-flash`, then `gemini-3.1-flash-lite`, and moves on when one fails.
- **Question generation** (`generate_question`): one question from role + difficulty + type (Technical / HR / Mixed), with "skills tested" and "one hint".
- **Answer evaluation** (`evaluate_answer`): score out of 10, strengths, mistakes, suggestions, better sample answer.
- **UI**: dashboard banner, setup form with 5 roles, 3 difficulties, 3 interview types, light/dark theme.

## What is broken or missing

- **Output is free text.** The score is inside a Markdown string, so it cannot be saved, averaged or charted.
- **No storage.** Everything lives in `st.session_state` and is lost on refresh. "Past Attempts" and "Performance" pages are placeholders.
- **No login, no users, no database, no tests.**
- **One question at a time.** No full interview session or final report.
- **Roles are hardcoded** (5 roles), and nothing is tied to a real job description or CV.
- `time.sleep(2)` inside the fallback loop blocks the whole app.

## What is reused in CareerPulse

| From `app.py` | Where it lives now | Change |
|---|---|---|
| Model fallback list + loop | `web/src/lib/ai.ts` (`callGemini`) | Same idea. Models can be overridden with `GEMINI_MODEL`. |
| Question prompt (role, difficulty, type, skills tested, hint) | `web/src/lib/prompts.ts` (`questionSetPrompt`) | Now asks for 5 questions at once, as JSON, and can focus on the missing skills from a CV match. |
| Evaluation prompt (score, strengths, mistakes, suggestions, better answer) | `web/src/lib/prompts.ts` (`evaluationPrompt`) | Same sections, but returned as JSON and scored with a 5-criteria rubric. |
| Roles, difficulties, interview types | `web/src/lib/constants.ts` | Same values. User can also type a custom role. |
| Light navy/blue palette | `web/src/app/globals.css` | Reused as the default theme. |

`app.py` is **kept unchanged** in the repo so the old app still runs (`streamlit run app.py`). It can be deleted once CareerPulse is live.
