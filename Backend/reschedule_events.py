"""Gives every event a fresh date so the site has past, current and upcoming events.

Run it from the Backend folder:   python reschedule_events.py
(Stop Flask first, and copy instance/eca_finder.db somewhere as a backup.)
"""
from datetime import date, timedelta

from app import app
from database import db
from models import Event

# A word in the event title -> the exact date that event must have.
PINNED = {"hackathon": "2026-12-06"}


def plan(n, today):
    """Dates for n events: 1 past, up to 2 happening today, some in the next days, the rest in 2027."""
    past = 1 if n >= 1 else 0
    now = min(2, max(0, n - past))
    rest = n - past - now
    in_2027 = max(1, rest // 3) if rest >= 2 else 0
    soon = rest - in_2027

    dates = [today - timedelta(days=3)] * past
    dates += [today] * now
    dates += [today + timedelta(days=1 + 2 * k) for k in range(soon)]  # +1, +3, +5 ... days
    first_2027 = max(date(2027, 1, 12), today + timedelta(days=45))
    dates += [first_2027 + timedelta(days=19 * k) for k in range(in_2027)]
    return dates


with app.app_context():
    today = date.today()
    events = Event.query.order_by(Event.id).all()
    pinned = [e for e in events if any(word in e.title.lower() for word in PINNED)]
    others = [e for e in events if e not in pinned]

    for e in pinned:
        word = next(w for w in PINNED if w in e.title.lower())
        e.date = PINNED[word]
    for e, d in zip(others, plan(len(others), today)):
        e.date = d.isoformat()
    db.session.commit()

    print(f"Today is {today}. New dates:")
    for e in Event.query.order_by(Event.date).all():
        days = (date.fromisoformat(e.date) - today).days
        label = "past" if days < 0 else "today" if days == 0 else f"in {days} days"
        print(f"  {e.date}  {label:<12} {e.title}")