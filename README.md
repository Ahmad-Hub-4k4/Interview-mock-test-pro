# CareerPulse (formerly Interview Mock Test Pro)

AI job-readiness web app for students and job seekers in Pakistan:
**CV vs Job Match → AI Mock Interview → Application Tracker → Progress Dashboard.**

| Folder | What |
|---|---|
| [`web/`](web) | The CareerPulse app (Next.js + Supabase + Gemini). Setup: [`web/README.md`](web/README.md) |
| [`docs/`](docs) | PRD, database, architecture, UI/UX, roadmap, audit of the old app |
| `app.py` | The original Streamlit prototype (kept for reference) |

## Old Streamlit app

```
pip install -r requirements.txt
streamlit run app.py
```
Set `GEMINI_API_KEY` as an environment secret. Never upload your API key to GitHub.
