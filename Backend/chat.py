import re
import time
from collections import defaultdict, deque
from datetime import date, timedelta

from models import Event, Post

_hits = defaultdict(deque)

# words that point to a category
CATEGORY_WORDS = {
    "tech": "Tech", "coding": "Tech",
    "sports": "Sports", "sport": "Sports", "football": "Sports",
    "cultural": "Cultural", "music": "Cultural", "dance": "Cultural",
    "workshop": "Workshops", "workshops": "Workshops",
    "social": "Social Service", "volunteer": "Social Service",
}
SKIP = {"event", "events", "with", "this", "that", "the", "and", "for", "when", "where", "what", "from"}

TIPS = (
    "Try asking:\n"
    "- events today\n- events this week\n- most popular events\n"
    "- when is the cultural night?\n- how do I find a team?"
)
HELP = "Hi! I am the ECA assistant. " + TIPS


def chat_allowed(who, limit=20, seconds=60):
    now = time.time()
    q = _hits[who]
    while q and now - q[0] > seconds:
        q.popleft()
    if len(q) >= limit:
        return False
    q.append(now)
    return True


def line(e):
    return f"{e.title}: {e.date}, {e.time}, {e.venue}"


def listing(title, events):
    if not events:
        return f"No events found for {title}."
    return title + ":\n" + "\n".join(line(e) for e in events[:5])


def how_to(words):
    """Answers for 'how do I ...' questions."""
    if words & {"register", "join", "going"}:
        return "Open an event and click I am going. You need to be logged in."
    if words & {"login", "log", "signup", "sign", "account"}:
        return "Click Sign up (or Log in) at the top right. Club admins tick the club box and enter their club code."
    if words & {"team", "member", "members", "teammate", "post"}:
        return "Open the Community page and post I need a member or I am looking for a team. Others can reply to you."
    if words & {"comment", "ask", "question"}:
        return "Open an event and write in the Discussion box. The organizer can reply."
    if words & {"share"}:
        return "On an event page use the Copy link button."
    if words & {"password", "forgot", "reset"}:
        return "On the Log in page click Forgot your password? and we will email you a reset link."
    return HELP


def get_reply(message, history=None, user=None):
    words = set(re.findall(r"[a-z0-9]+", (message or "").lower()))
    if not words:
        return "Please type a question.", "basic"

    events = Event.query.order_by(Event.date).all()
    today = date.today()
    upcoming = [e for e in events if e.date >= today.isoformat()]

    if words & {"hi", "hello", "hey", "help"}:
        return HELP, "basic"
    if "how" in words:
        return how_to(words), "basic"

    # people looking for teammates
    if words & {"member", "members", "teammate", "team", "teams"}:
        count = Post.query.filter(Post.kind.in_(["member", "team"])).count()
        noun = "request" if count == 1 else "requests"
        return (
            f"There {'is' if count == 1 else 'are'} {count} team {noun} on the Community page. Open it to reply or to post your own.",
            "basic",
        )

    # a date
    if "today" in words:
        return listing("Events today", [e for e in events if e.date == today.isoformat()]), "basic"
    if "tomorrow" in words:
        return listing("Events tomorrow", [e for e in events if e.date == (today + timedelta(days=1)).isoformat()]), "basic"
    if words & {"week", "weekly"}:
        end = (today + timedelta(days=6)).isoformat()
        return listing("Events in the next 7 days", [e for e in upcoming if e.date <= end]), "basic"

    # one event, found by a word from its title
    for e in events:
        title_words = {w for w in re.findall(r"[a-z0-9]+", e.title.lower()) if len(w) >= 4 and w not in SKIP}
        if words & title_words:
            return f"{line(e)}\n{len(e.registrations)} going", "basic"

    # popular
    if words & {"popular", "trending", "best"}:
        top = sorted(upcoming, key=lambda e: len(e.registrations), reverse=True)
        return listing("Most popular upcoming events", top[:3]), "basic"

    # a category
    for word, category in CATEGORY_WORDS.items():
        if word in words:
            return listing(f"Upcoming {category} events", [e for e in upcoming if e.category == category]), "basic"

    if words & {"events", "event", "upcoming", "happening"}:
        return listing("Upcoming events", upcoming), "basic"

    return "Sorry, I did not understand that. " + TIPS, "basic"