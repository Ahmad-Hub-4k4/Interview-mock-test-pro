"""Tests for the app. They never call Gemini, so no API key is needed."""
import json
import sys
from pathlib import Path

import pytest
from streamlit.testing.v1 import AppTest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))  # so the tests and the app can import interview_ai

import interview_ai as ai  # noqa: E402

APP = str(ROOT / "app.py")
PAGES = ["Home", "Practice", "Progress", "Settings"]
SETUP = {"role": "Python Developer", "level": "Beginner", "kind": "Technical", "total": 1}
QUESTION = {"question": "What is a list?", "skills": ["Python"], "hint": "Think of order."}
REVIEW = {
    "question": "What is a list?", "answer": "An ordered collection.", "role": "Python Developer",
    "score": 8, "relevance": 9, "clarity": 8, "structure": 7,
    "strengths": ["Clear"], "mistakes": [], "tips": ["Give an example"],
    "better_answer": "A list is an ordered, changeable collection, like [1, 2, 3].",
}


@pytest.fixture
def app(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    return AppTest.from_file(APP, default_timeout=30).run()


def html(app):
    """All the custom HTML on the screen, as one string."""
    return " ".join(block.proto.body for block in app.get("html"))


def click(app, label):
    return [b for b in app.button if b.label == label][0].click().run()


# ---------- Screens ----------

@pytest.mark.parametrize("page", PAGES)
def test_every_page_opens(app, page):
    app.radio(key="page").set_value(page).run()
    assert not app.exception


def test_missing_key_is_reported(app):
    app.radio(key="page").set_value("Settings").run()
    assert [w.value for w in app.warning] == ["Gemini key missing"]
    assert not app.success


def test_key_is_detected(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "not-a-real-key")
    app = AppTest.from_file(APP, default_timeout=30).run()
    app.radio(key="page").set_value("Settings").run()
    assert [s.value for s in app.success] == ["Gemini key found"]


def test_whole_interview_from_start_to_summary(app, monkeypatch):
    replies = {"question": "What is a list?", "score": 6, "better_answer": "B"}
    monkeypatch.setattr(ai, "ask_gemini", lambda prompt, key: json.dumps(replies))
    click(app, "Data Analyst")
    click(app, "Start interview")
    assert app.session_state["setup"]["role"] == "Data Analyst"
    for number in range(1, 4):
        assert f"Question {number} of 3" in html(app)
        app.text_area[0].set_value("An ordered collection.")
        click(app, "Submit answer")
        click(app, "Next question" if number < 3 else "See result")
    assert not app.exception
    assert "Interview complete" in html(app)
    click(app, "New interview")
    assert "Set up the room" in html(app)


def test_answers_cannot_add_html_to_the_page(app):
    app.session_state["history"] = [{**REVIEW, "tips": ["<b>bold</b>"]}]
    app.radio(key="page").set_value("Progress").run()
    assert "&lt;b&gt;bold" in html(app)


def test_theme_is_kept_after_leaving_settings(app):
    app.radio(key="page").set_value("Settings").run()
    app.radio(key="theme_choice").set_value("Dark").run()
    app.radio(key="page").set_value("Home").run()
    assert app.session_state["theme"] == "Dark"
    app.radio(key="page").set_value("Settings").run()
    assert app.radio(key="theme_choice").value == "Dark"


def test_empty_answer_is_refused(app):
    app.session_state["setup"] = SETUP
    app.session_state["questions"] = [QUESTION]
    app.radio(key="page").set_value("Practice").run()
    submit = [b for b in app.main.button if b.label.startswith("Submit")][0]
    submit.click().run()
    assert "Please write your answer first." in [w.value for w in app.main.warning]
    assert app.session_state["results"] == []


def test_review_then_summary(app):
    app.session_state["setup"] = SETUP
    app.session_state["questions"] = [QUESTION]
    app.session_state["results"] = [REVIEW]
    app.session_state["history"] = [REVIEW]
    app.session_state["show_review"] = True
    app.radio(key="page").set_value("Practice").run()
    assert "Strong answer" in html(app)

    [b for b in app.main.button if b.label.startswith("See result")][0].click().run()
    assert not app.exception
    assert "Interview complete" in html(app)
    assert "8.0<small>/10" in html(app)


def test_progress_shows_history(app):
    app.session_state["history"] = [REVIEW, {**REVIEW, "score": 6}]
    app.radio(key="page").set_value("Progress").run()
    assert not app.exception
    assert "2 answers, averaging 7.0/10" in html(app)


# ---------- Gemini helpers ----------

def test_parse_json_reads_json_inside_text():
    assert ai.parse_json('Here: {"score": 7} done') == {"score": 7}
    assert ai.parse_json("not json") == {}


def test_to_score_handles_odd_values():
    assert ai.to_score("7/10") == 7
    assert ai.to_score(12) == 10
    assert ai.to_score(None) == 0
    assert ai.to_score(float("inf")) == 0
    assert ai.to_score(float("nan")) == 0


def test_review_answer_cleans_the_reply(monkeypatch):
    reply = {"score": "9", "clarity": 8, "strengths": "Good example", "better_answer": "B"}
    monkeypatch.setattr(ai, "ask_gemini", lambda prompt, key: json.dumps(reply))
    review = ai.review_answer("key", "Python Developer", "Q", "A")
    assert review["score"] == 9
    assert review["relevance"] == 0
    assert review["strengths"] == ["Good example"]
    assert review["mistakes"] == []


def test_long_answers_are_cut_before_they_are_sent(monkeypatch):
    sent = []
    monkeypatch.setattr(ai, "ask_gemini", lambda prompt, key: sent.append(prompt) or '{"score": 5}')
    ai.review_answer("key", "Python Developer", "Q", "§" * 9000)
    assert sent[0].count("§") == ai.MAX_ANSWER


def test_wrong_key_gives_clear_error(monkeypatch):
    class Client:
        def __init__(self, api_key, http_options):
            self.models = self

        def generate_content(self, **kwargs):
            raise ValueError("400 INVALID_ARGUMENT. API key not valid.")

    monkeypatch.setattr(ai.genai, "Client", Client)
    with pytest.raises(RuntimeError, match="did not accept the API key"):
        ai.ask_gemini("hello", "wrong")


def test_missing_key_gives_clear_error():
    with pytest.raises(RuntimeError, match="API key not found"):
        ai.ask_gemini("hello", None)
