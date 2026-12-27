"""Smoke tests for the Streamlit app. They never call Gemini."""
from pathlib import Path

import pytest
from streamlit.testing.v1 import AppTest

APP = str(Path(__file__).resolve().parents[1] / "app.py")
PAGES = ["Dashboard", "Start Test", "Past Attempts", "Performance", "Settings"]


@pytest.fixture
def app(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    return AppTest.from_file(APP, default_timeout=30).run()


@pytest.mark.parametrize("page", PAGES)
def test_every_page_opens(app, page):
    app.sidebar.radio[0].set_value(page).run()
    assert not app.exception


def test_missing_key_is_reported(app):
    assert [w.value for w in app.sidebar.warning] == ["Gemini key missing"]
    assert not app.sidebar.success


def test_key_is_detected(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "not-a-real-key")
    app = AppTest.from_file(APP, default_timeout=30).run()
    assert [s.value for s in app.sidebar.success] == ["Gemini key found"]


def test_theme_is_kept_after_leaving_settings(app):
    app.sidebar.radio[0].set_value("Settings").run()
    app.main.radio[0].set_value("Dark").run()
    app.sidebar.radio[0].set_value("Dashboard").run()
    assert app.session_state["theme"] == "Dark"
    app.sidebar.radio[0].set_value("Settings").run()
    assert app.main.radio[0].value == "Dark"


def test_empty_answer_is_refused(app):
    app.session_state["question"] = "What is a list?"
    app.session_state["role"] = "Python Developer"
    app.sidebar.radio[0].set_value("Start Test").run()
    submit = [b for b in app.main.button if b.label.startswith("Submit")][0]
    submit.click().run()
    assert "Please write your answer first." in [w.value for w in app.main.warning]
    assert app.session_state["attempts"] == 0
