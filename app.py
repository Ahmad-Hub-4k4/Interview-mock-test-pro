"""Interview Mock Test Pro: practise interview questions and get AI feedback.

Run it with:  streamlit run app.py
"""
import os
from html import escape
from pathlib import Path
from textwrap import shorten

import streamlit as st

import art
import interview_ai as ai

st.set_page_config(page_title="Interview Mock Test Pro", page_icon=art.data_uri(art.logo()), layout="wide")

PAGES = ["Home", "Practice", "Progress", "Settings"]
ROLES = ["Python Developer", "Web Developer", "Data Analyst", "AI Engineer", "Software Engineer"]
LEVELS = ["Beginner", "Intermediate", "Advanced"]
KINDS = ["Technical", "HR", "Mixed"]

THEMES = {
    "Light": {"bg": "#F1F3FB", "card": "#FFFFFF", "text": "#1B1B3A", "muted": "#5C6085",
              "border": "#D5D9EC", "mint-tint": "#D5F2E7"},
    "Dark": {"bg": "#15162E", "card": "#22244A", "text": "#F2F3FC", "muted": "#AEB2D3",
             "border": "#3D4070", "mint-tint": "#1C4A48"},
}
BRAND = {"ink": art.INK, "wall": art.WALL, "floor": art.FLOOR, "marigold": art.MARIGOLD}
FONTS = ("https://fonts.googleapis.com/css2?family=Albert+Sans:wght@400;600;700"
         "&family=Gabarito:wght@700;800&display=swap")


# ---------- Memory for this browser session ----------
# Everything resets when the page is refreshed. There is no database.

DEFAULTS = {
    "page": "Home",
    "theme": "Light",
    "pick_role": ROLES[0],
    "pick_level": LEVELS[0],
    "pick_kind": KINDS[0],
    "pick_total": 3,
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


def start_interview():
    state = st.session_state
    picked = {"role": state.pick_role, "level": state.pick_level,
              "kind": state.pick_kind, "total": state.pick_total}
    reset_session()
    state.setup = picked


def choose_role(role):
    st.session_state.pick_role = role
    go_to("Practice")


def next_question():
    st.session_state.show_review = False


def load_css(theme):
    colours = "".join(f"--{name}: {value};" for name, value in {**BRAND, **THEMES[theme]}.items())
    room = f"--room: url({art.data_uri(art.room(ROLES[0]))});"
    css = (Path(__file__).parent / "style.css").read_text(encoding="utf-8")
    st.markdown(f"<style>@import url('{FONTS}');\n:root {{{colours}{room}}}\n{css}</style>",
                unsafe_allow_html=True)


def verdict(score):
    """The words, CSS class and colour that go with a score."""
    if score >= 8:
        return "Strong answer", "good", art.MINT
    if score >= 5:
        return "Getting there", "ok", art.MARIGOLD
    return "Needs another go", "low", art.CORAL


def pips(score):
    return '<div class="pips">' + "".join(
        f'<i class="{"on" if i < score else ""}"></i>' for i in range(10)) + "</div>"


def score_lines(results):
    rows = "".join(
        f'<div class="line" style="--c:{verdict(r["score"])[2]}"><span class="no">{i}</span>'
        f'<span>{escape(r["question"].replace("`", ""))}</span>{pips(r["score"])}<strong>{r["score"]}/10</strong></div>'
        for i, r in enumerate(results, start=1))
    st.html(f'<div class="lines">{rows}</div>')


def notes(title, colour, items, empty):
    lines = "".join(f"<li>{escape(item)}</li>" for item in items or [empty])
    return f'<h3 style="--c:{colour}">{title}</h3><ul>{lines}</ul>'


# ---------- Pages ----------

EXAMPLE = """
<h2 class="title">Every answer comes back marked</h2>
<p class="lead">An example of what the interviewer looks for.</p>
<div class="marked">
  <div class="sheet"><b>Tell me about a time you fixed a difficult bug.</b>
    <p>Our checkout page was failing for some customers. <mark class="good">I compared the failed
    orders and saw they all had an empty postcode.</mark> <mark class="fix">We fixed it</mark> and
    added a test, and <mark class="tip">things got a lot better after that.</mark></p></div>
  <ol>
    <li><span class="n good">1</span><span><strong>Strength.</strong> Shows how you found the cause, not only the fix.</span></li>
    <li><span class="n fix">2</span><span><strong>Mistake.</strong> Who is "we"? Say what you did yourself.</span></li>
    <li><span class="n tip">3</span><span><strong>Tip.</strong> End with a number, such as how many orders failed afterwards.</span></li>
  </ol>
</div>
"""


def home_page():
    in_progress = st.session_state.setup is not None
    with st.container(key="hero"):
        st.html('<h1>Take a seat. Let’s practise.</h1>'
                '<p class="say">Answer interview questions for the job you want, '
                "then see your score and a stronger answer.</p>")
        st.button("Continue interview" if in_progress else "Start an interview",
                  type="primary", on_click=go_to, args=("Practice",))

    if not in_progress:
        st.html('<h2 class="title">Which chair is yours?</h2>'
                '<p class="lead">Pick a job and we’ll set up the room.</p>')
        with st.container(key="seats"):
            for column, role in zip(st.columns(len(ROLES)), ROLES):
                with column:
                    st.html(f'<div class="seat">{art.img(art.chair(role))}</div>')
                    st.button(role, on_click=choose_role, args=(role,))

    st.html(EXAMPLE)


def setup_page():
    st.html('<h1 class="title">Set up the room</h1>'
            '<p class="lead">Choose the interview you want to practise.</p>')
    if not get_api_key():
        st.warning("Gemini key missing. Add it first: the Settings page shows how.")
    left, right = st.columns([1.15, 1], gap="large")
    with left, st.container(key="choices"):
        role = st.radio("Job role", ROLES, key="pick_role", horizontal=True)
        level = st.radio("Level", LEVELS, key="pick_level", horizontal=True)
        kind = st.radio("Question type", KINDS, key="pick_kind", horizontal=True)
        total = st.radio("How many questions", [3, 5], key="pick_total", horizontal=True)
        st.button("Start interview", type="primary", on_click=start_interview)
    with right:
        st.html(f'<div class="preview">{art.img(art.room(role), alt="Two chairs at a table")}'
                f"<p>{role}, {level.lower()} level, {total} {kind if kind == 'HR' else kind.lower()} questions</p></div>")


def show_review(review, name="now"):
    """The score on top, then both answers next to the interviewer's notes."""
    words, css_class, _ = verdict(review["score"])
    meters = "".join(
        f'<div class="meter"><span>{part.title()}</span>{pips(review[part])}<span>{review[part]}</span></div>'
        for part in ("relevance", "clarity", "structure"))
    st.html(f'<div class="verdict {css_class}"><div class="big">{review["score"]}<small>/10</small></div>'
            f'<div class="word">{words}</div><div>{meters}</div></div>')

    left, right = st.columns([1.7, 1], gap="large")
    with left:
        with st.container(key=f"given-{name}"):
            st.html("<h3>Your answer</h3>")
            st.write(review["answer"])
        with st.container(key=f"better-{name}"):
            st.html("<h3>A stronger answer</h3>")
            st.write(review["better_answer"])
    with right:
        st.html('<div class="notes">'
                + notes("Strengths", art.MINT, review["strengths"], "Nothing stood out yet.")
                + notes("Mistakes", art.CORAL, review["mistakes"], "No big mistakes.")
                + notes("Tips", art.MARIGOLD, review["tips"], "No tips this time.") + "</div>")


def summary():
    results = st.session_state.results
    score = average(results)
    st.html(f'<div class="verdict {verdict(score)[1]}"><div class="big">{score}<small>/10</small></div>'
            f'<div class="word">Interview complete</div>'
            f"<div>This is your average for {len(results)} answers. "
            "Open Progress to read the notes again.</div></div>")
    score_lines(results)
    st.button("New interview", type="primary", on_click=reset_session)


def practice_page():
    setup = st.session_state.setup
    if setup is None:
        setup_page()
        return

    questions = st.session_state.questions
    results = st.session_state.results
    done, total = len(results), setup["total"]

    if st.session_state.show_review:
        heading = f"Question {done}, marked"
    elif done == total:
        heading = "That’s the interview"
    else:
        heading = f"Question {done + 1} of {total}"
    chairs = art.img(art.waiting_row(setup["role"], done, total), alt=f"{done} of {total} answered")
    st.html(f'<div class="row"><div><h1>{heading}</h1><p>{setup["role"]}, {setup["level"].lower()} level</p>'
            f"</div>{chairs}</div>")

    # 1. Show the review of the answer that was just marked.
    if st.session_state.show_review:
        show_review(results[-1])
        label = "Next question" if done < total else "See result"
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

    # 4. The interviewer asks from the right, the candidate answers from the left.
    question = questions[-1]
    bubble, seat = st.columns([6, 1], vertical_alignment="bottom")
    with bubble, st.container(key="question"):
        st.markdown(f"### {question['question']}")
        if question["skills"]:
            st.markdown("Looking for: " + ", ".join(question["skills"]))
        if question["hint"]:
            with st.expander("Give me a hint"):
                st.write(question["hint"])
    seat.html(art.img(art.interviewer(), "speaker"))

    seat, bubble = st.columns([1, 6], vertical_alignment="bottom")
    seat.html(art.img(art.chair(setup["role"]), "speaker"))
    with bubble, st.container(key="reply"), st.form(f"answer_{done}"):
        answer = st.text_area("Your answer", height=190, max_chars=ai.MAX_ANSWER,
                              placeholder="Answer as if they were sitting in front of you.")
        if setup["kind"] != "Technical":
            st.caption("Try STAR: Situation, Task, Action, Result.")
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
    history = st.session_state.history
    if not history:
        with st.container(key="empty"):
            st.html(f'<div class="empty">{art.img(art.chair(ROLES[0]))}'
                    '<h1 class="title">This chair is still empty</h1>'
                    '<p class="lead">Your scores show up here after your first answer.</p></div>')
            st.button("Start an interview", type="primary", on_click=go_to, args=("Practice",))
        return

    count = f"{len(history)} answer{'s' if len(history) > 1 else ''}"
    st.html(f'<h1 class="title">{count}, averaging {average(history)}/10</h1>'
            f'<p class="lead">Your best so far is {max(r["score"] for r in history)}/10. '
            "Scores are kept until you refresh the page.</p>")
    bars = "".join(f'<div style="--c:{verdict(r["score"])[2]};height:{r["score"] * 10}%">{r["score"]}</div>'
                   for r in history[-12:])
    st.html(f'<div class="bars">{bars}</div>')

    for number, review in reversed(list(enumerate(history, start=1))):
        question = shorten(review["question"], width=90, placeholder="…")
        with st.expander(f"{number}. {review['score']}/10 · {question}"):
            show_review(review, name=str(number))


def settings_page():
    st.html('<h1 class="title">Settings</h1>')
    st.radio(
        "Theme",
        ["Light", "Dark"],
        index=["Light", "Dark"].index(st.session_state.theme),
        key="theme_choice",
        on_change=save_theme,
        horizontal=True,
    )
    st.html('<h2 class="title">Gemini key</h2>')
    if get_api_key():
        st.success("Gemini key found")
    else:
        st.warning("Gemini key missing")
    st.write("Put `GEMINI_API_KEY` in `.streamlit/secrets.toml`. Never put it in the code.")


# ---------- Layout ----------

load_css(st.session_state.theme)

with st.container(key="topbar"):
    brand, menu = st.columns([1, 1.2])
    second = art.WALL if st.session_state.theme == "Light" else "#7C8AFF"
    brand.html(f'<div class="brand">{art.img(art.logo(second))}<span>Interview Mock Test</span></div>')
    menu.radio("Menu", PAGES, key="page", horizontal=True, label_visibility="collapsed")

PAGE_FUNCTIONS = {
    "Home": home_page,
    "Practice": practice_page,
    "Progress": progress_page,
    "Settings": settings_page,
}
PAGE_FUNCTIONS[st.session_state.page]()
