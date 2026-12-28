"""Interview Mock Test Pro: practise interview questions and get AI feedback.

Run it with:  streamlit run app.py
"""
import os
from pathlib import Path

import streamlit as st

import interview_ai as ai

st.set_page_config(page_title="Interview Mock Test Pro", page_icon="🎯", layout="wide")

PAGES = ["Home", "Practice", "Progress", "Settings"]
ROLES = ["Python Developer", "Web Developer", "Data Analyst", "AI Engineer", "Software Engineer"]
LEVELS = ["Beginner", "Intermediate", "Advanced"]
KINDS = ["Technical", "HR", "Mixed"]

THEMES = {
    "Light": {"bg": "#F5F7FB", "card": "#FFFFFF", "text": "#16213E",
              "muted": "#64748B", "border": "#E2E8F0", "primary": "#2563EB"},
    "Dark": {"bg": "#0F172A", "card": "#1E293B", "text": "#F1F5F9",
             "muted": "#94A3B8", "border": "#334155", "primary": "#3B82F6"},
}


# ---------- Memory for this browser session ----------
# Everything resets when the page is refreshed. There is no database.

DEFAULTS = {
    "page": "Home",
    "theme": "Light",
    "setup": None,         # role, level, kind and number of questions
    "questions": [],       # questions asked in this interview
    "results": [],         # reviews for this interview
    "history": [],         # every review since the app was opened
    "show_review": False,  # True right after an answer is marked
}
for key, value in DEFAULTS.items():
    if key not in st.session_state:
        st.session_state[key] = value


# ---------- Small helpers ----------

def get_api_key():
    """Read the key from an environment variable or .streamlit/secrets.toml."""
    key = os.environ.get("GEMINI_API_KEY")
    if not key:
        try:
            key = st.secrets["GEMINI_API_KEY"]
        except Exception:
            key = None
    return key


def average(results):
    return round(sum(r["score"] for r in results) / len(results), 1)


def go_to(page):
    st.session_state.page = page


def save_theme():
    # A widget's own key is dropped when its page is hidden,
    # so the choice is copied to a key that stays.
    st.session_state.theme = st.session_state.theme_choice


def reset_session():
    st.session_state.setup = None
    st.session_state.questions = []
    st.session_state.results = []
    st.session_state.show_review = False


def next_question():
    st.session_state.show_review = False


def load_css(theme):
    colors = "".join(f"--{name}: {value};" for name, value in THEMES[theme].items())
    css = (Path(__file__).parent / "style.css").read_text()
    st.markdown(f"<style>:root {{{colors}}}\n{css}</style>", unsafe_allow_html=True)


def card(icon, title, text):
    st.markdown(
        f'<div class="card"><div class="card-icon">{icon}</div>'
        f"<h3>{title}</h3><p>{text}</p></div>",
        unsafe_allow_html=True,
    )


def bullets(items, empty="Nothing here."):
    for item in items or [empty]:
        st.markdown(f"- {item}")


# ---------- Pages ----------

def home_page():
    st.markdown(
        '<div class="hero"><h1>Practise interviews. Get real feedback.</h1>'
        "<p>Answer. Get a score. Improve.</p></div>",
        unsafe_allow_html=True,
    )
    col1, col2, col3 = st.columns(3)
    with col1:
        card("🧭", "Choose", "Role, level and type.")
    with col2:
        card("✍️", "Answer", "Write like a real interview.")
    with col3:
        card("📈", "Improve", "Score, tips, better answer.")

    history = st.session_state.history
    m1, m2, m3 = st.columns(3)
    m1.metric("Answered", len(history))
    m2.metric("Average", f"{average(history)}/10" if history else "-")
    m3.metric("Best", f"{max(r['score'] for r in history)}/10" if history else "-")

    st.button("Start practice →", type="primary", on_click=go_to, args=("Practice",))


def setup_form():
    st.title("New interview")
    with st.form("setup"):
        col1, col2 = st.columns(2)
        role = col1.selectbox("Job role", ROLES)
        level = col1.selectbox("Level", LEVELS)
        kind = col2.selectbox("Question type", KINDS)
        total = col2.radio("Questions", [3, 5], horizontal=True)
        start = st.form_submit_button("Start interview", type="primary")

    if start:
        reset_session()
        st.session_state.setup = {"role": role, "level": level, "kind": kind, "total": total}
        st.rerun()


def show_review(review):
    """Scores on top, then feedback on the left and the answers on the right."""
    cols = st.columns(4)
    cols[0].metric("Score", f"{review['score']}/10")
    cols[1].metric("Relevance", f"{review['relevance']}/10")
    cols[2].metric("Clarity", f"{review['clarity']}/10")
    cols[3].metric("Structure", f"{review['structure']}/10")

    left, right = st.columns(2)
    with left:
        st.markdown("**✅ Strengths**")
        bullets(review["strengths"])
        st.markdown("**⚠️ Mistakes**")
        bullets(review["mistakes"], "No big mistakes.")
        st.markdown("**💡 Tips**")
        bullets(review["tips"])
    with right:
        with st.container(border=True):
            st.markdown("**Your answer**")
            st.write(review["answer"])
        with st.container(border=True):
            st.markdown("**Better answer**")
            st.write(review["better_answer"])


def summary():
    results = st.session_state.results
    st.success(f"Interview complete. Average score: {average(results)}/10")
    rows = [{"#": i, "Question": r["question"], "Score": r["score"]}
            for i, r in enumerate(results, start=1)]
    st.dataframe(rows, hide_index=True)
    st.button("New interview", type="primary", on_click=reset_session)


def practice_page():
    setup = st.session_state.setup
    if setup is None:
        setup_form()
        return

    questions = st.session_state.questions
    results = st.session_state.results
    done, total = len(results), setup["total"]

    st.markdown(f"#### {setup['role']} · {setup['level']} · {setup['kind']}")
    st.progress(done / total, text=f"{done} of {total} answered")

    # 1. Show the review of the answer that was just marked.
    if st.session_state.show_review:
        show_review(results[-1])
        label = "Next question →" if done < total else "See result →"
        st.button(label, type="primary", on_click=next_question)
        return

    # 2. All questions answered: show the summary.
    if done == total:
        summary()
        return

    # 3. Get the next question from Gemini if it is not there yet.
    if len(questions) == done:
        with st.spinner("Preparing your question..."):
            try:
                asked = [q["question"] for q in questions]
                questions.append(ai.new_question(
                    get_api_key(), setup["role"], setup["level"], setup["kind"], asked))
            except Exception as error:
                st.error(str(error))
                st.button("Try again")
                return

    # 4. Show the question and the answer box.
    question = questions[-1]
    with st.container(border=True):
        st.markdown(f"### {question['question']}")
        if question["skills"]:
            st.caption("Skills: " + ", ".join(question["skills"]))
        if question["hint"]:
            with st.expander("Hint"):
                st.write(question["hint"])
    if setup["kind"] != "Technical":
        st.caption("Tip: use STAR (Situation, Task, Action, Result).")

    with st.form(f"answer_{done}"):
        answer = st.text_area("Your answer", height=180, placeholder="Type your answer...")
        submitted = st.form_submit_button("Submit answer", type="primary")

    if submitted:
        if not answer.strip():
            st.warning("Please write your answer first.")
            return
        with st.spinner("Checking your answer..."):
            try:
                review = ai.review_answer(get_api_key(), setup["role"],
                                          question["question"], answer)
            except Exception as error:
                st.error(str(error))
                return
        review.update(question=question["question"], answer=answer, role=setup["role"])
        results.append(review)
        st.session_state.history.append(review)
        st.session_state.show_review = True
        st.rerun()


def progress_page():
    st.title("Progress")
    history = st.session_state.history
    if not history:
        st.info("No answers yet. Start on the Practice page.")
        return

    m1, m2, m3 = st.columns(3)
    m1.metric("Answered", len(history))
    m2.metric("Average", f"{average(history)}/10")
    m3.metric("Best", f"{max(r['score'] for r in history)}/10")
    st.line_chart({"Score": [r["score"] for r in history]})
    st.caption("Saved until you refresh the page.")

    for number, review in reversed(list(enumerate(history, start=1))):
        with st.expander(f"{number}. {review['score']}/10 · {review['question'][:70]}"):
            show_review(review)


def settings_page():
    st.title("Settings")
    st.radio(
        "Theme",
        ["Light", "Dark"],
        index=["Light", "Dark"].index(st.session_state.theme),
        key="theme_choice",
        on_change=save_theme,
        horizontal=True,
    )
    st.subheader("Gemini key")
    st.write("Put `GEMINI_API_KEY` in `.streamlit/secrets.toml`. Never put it in the code.")


# ---------- Layout ----------

load_css(st.session_state.theme)

with st.sidebar:
    st.markdown("## 🎯 Interview Pro")
    st.radio("Menu", PAGES, key="page", label_visibility="collapsed")
    st.divider()
    if get_api_key():
        st.success("Gemini key found")
    else:
        st.warning("Gemini key missing")

PAGE_FUNCTIONS = {
    "Home": home_page,
    "Practice": practice_page,
    "Progress": progress_page,
    "Settings": settings_page,
}
PAGE_FUNCTIONS[st.session_state.page]()
