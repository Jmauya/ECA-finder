import os
import re
import secrets
import uuid
from datetime import datetime
from functools import wraps
from chat import chat_allowed, get_reply

from flask import Flask, abort, g, jsonify, request, send_from_directory
from flask_cors import CORS
from itsdangerous import BadSignature, URLSafeTimedSerializer
from werkzeug.security import check_password_hash, generate_password_hash
from werkzeug.utils import secure_filename

from database import db, init_db
from models import Event, EventUpdate, Post, Registration, SavedEvent, User
from chat import get_reply
from admin_api import notify_event, register_admin_api
from account_api import register_account_api

app = Flask(__name__)
CORS(app)
init_db(app)


# ---------- settings ----------

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "gif", "webp"}
app.config["MAX_CONTENT_LENGTH"] = 3 * 1024 * 1024

CLUB_ADMIN_CODE = os.environ.get("CLUB_ADMIN_CODE", "ECA-CLUB-2026")
TOKEN_MAX_AGE = 7 * 24 * 3600


def load_secret():
    key = os.environ.get("SECRET_KEY")

    if key:
        return key

    os.makedirs(app.instance_path, exist_ok=True)
    path = os.path.join(app.instance_path, "secret.key")

    if os.path.exists(path):
        with open(path) as f:
            return f.read().strip()

    key = secrets.token_hex(32)

    with open(path, "w") as f:
        f.write(key)

    return key


serializer = URLSafeTimedSerializer(load_secret())


CATEGORY_COLORS = {
    "Tech": "#BFD7F2",
    "Sports": "#F6D3B8",
    "Cultural": "#D6E6C8",
    "Workshops": "#E3D2F0",
    "Social Service": "#F2C4C4",
}


SEED = [
    (
        "Metro Hackathon 2026", "Tech", "Computer Science Club",
        "2026-11-21", "9:00 AM", "Lab-307",
        "A 24-hour team hackathon for students of all departments.",
        ["Registration deadline extended by two days."]
    ),
    (
        "Inter-Department Football", "Sports", "Sports Board",
        "2026-11-15", "3:00 PM", "University Field",
        "Department teams compete in a knockout football tournament.",
        ["Further updates will be posted on this page."]
    ),
    (
        "Cultural Night", "Cultural", "Cultural Society",
        "2026-11-18", "6:00 PM", "M Habibur Rahman Library",
        "An evening of music, dance and drama performed by students.",
        []
    ),
    (
        "Photography Workshop", "Workshops", "Media Club",
        "2026-11-20", "11:00 AM", "Room 402",
        "Learn composition and lighting basics.",
        []
    ),
    (
        "Open Mic and Debate", "Cultural", "Debating Society",
        "2026-11-22", "4:00 PM", "Room 301",
        "Speak on a topic of your choice or join the friendly debate rounds.",
        []
    ),
    (
        "Blood Donation Drive", "Social Service", "Red Crescent",
        "2026-11-25", "10:00 AM", "Auditorium",
        "Donate blood with certified medical staff on site.",
        []
    ),
]


def seed():
    if User.query.count() == 0:

        db.session.add(
            User(
                name="Demo Club Admin",
                email="admin@eca.test",
                role="club_admin",
                club="Computer Science Club",
                password_hash=generate_password_hash("Admin123!")
            )
        )

        db.session.add(
            User(
                name="Demo Student",
                email="student@eca.test",
                role="student",
                password_hash=generate_password_hash("Student123!")
            )
        )

        db.session.commit()

    if Event.query.count() == 0:

        admin = User.query.filter_by(
            email="admin@eca.test"
        ).first()

        for title, cat, club, date, time, venue, desc, updates in SEED:

            event = Event(
                title=title,
                category=cat,
                club=club,
                date=date,
                time=time,
                venue=venue,
                description=desc,
                color=CATEGORY_COLORS.get(cat, "#E3E8F2"),
                created_by=admin.id if admin else None
            )

            event.updates = [
                EventUpdate(message=m) for m in updates
            ]

            db.session.add(event)

        db.session.commit()


with app.app_context():
    seed()


# ---------- helpers ----------

def valid_date(text):
    try:
        datetime.strptime(text, "%Y-%m-%d")
        return True
    except ValueError:
        return False


def save_image(file):
    filename = secure_filename(file.filename or "")
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""

    if ext not in ALLOWED_EXTENSIONS:
        return None

    name = f"{uuid.uuid4().hex}.{ext}"
    file.save(os.path.join(UPLOAD_DIR, name))

    return name


def remove_image(name):
    if name:
        path = os.path.join(UPLOAD_DIR, name)

        if os.path.exists(path):
            os.remove(path)


def current_user():
    header = request.headers.get("Authorization", "")

    if not header.startswith("Bearer "):
        return None

    try:
        data = serializer.loads(
            header[7:],
            max_age=TOKEN_MAX_AGE
        )
    except BadSignature:
        return None

    return db.session.get(User, data["uid"])


def login_required(role=None):

    def decorator(fn):

        @wraps(fn)
        def wrapper(*args, **kwargs):

            user = current_user()

            if not user:
                return jsonify({"error": "Please log in first"}), 401

            if role and user.role != role:
                return jsonify({
                    "error": "You do not have permission to do this"
                }), 403

            g.user = user

            return fn(*args, **kwargs)

        return wrapper

    return decorator


def owned_event(event_id):
    event = db.get_or_404(Event, event_id)

    if event.created_by != g.user.id:
        abort(403)

    return event


def user_state(user, token=None):

    state = {
        "user": user.to_dict(),
        "registered": [
            r.event_id for r in Registration.query.filter_by(user_id=user.id)
        ],
        "saved": [
            s.event_id for s in SavedEvent.query.filter_by(user_id=user.id)
        ],
    }

    if token:
        state["token"] = token

    return state


@app.errorhandler(403)
def forbidden(_):
    return jsonify({"error": "You can only manage your own events"}), 403


register_admin_api(app, login_required, current_user)
register_account_api(app, login_required, load_secret())


@app.errorhandler(404)
def not_found(_):
    return jsonify({"error": "Not found"}), 404


@app.errorhandler(413)
def too_large(_):
    return jsonify({
        "error": "Picture is too large (maximum 3 MB)"
    }), 413


# ---------- accounts ----------

@app.post("/api/auth/register")
def register():

    data = request.get_json(silent=True) or {}

    name = str(data.get("name", "")).strip()
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", ""))
    code = str(data.get("club_code", "")).strip()
    club = str(data.get("club", "")).strip()

    if not name:
        return jsonify({"error": "Please enter your name"}), 400

    if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", email):
        return jsonify({"error": "Please enter a valid email address"}), 400

    if len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters"}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({
            "error": "An account with this email already exists"
        }), 409

    role = "student"

    if code:

        if code != CLUB_ADMIN_CODE:
            return jsonify({
                "error": "That club admin code is not correct"
            }), 400

        if not club:
            return jsonify({
                "error": "Please enter your club name"
            }), 400

        role = "club_admin"

    user = User(
        name=name,
        email=email,
        role=role,
        club=club if role == "club_admin" else "",
        password_hash=generate_password_hash(password)
    )

    db.session.add(user)
    db.session.commit()

    return jsonify(
        user_state(user, serializer.dumps({"uid": user.id}))
    ), 201


@app.post("/api/auth/login")
def login():

    data = request.get_json(silent=True) or {}

    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", ""))

    user = User.query.filter_by(email=email).first()

    if not user or not check_password_hash(user.password_hash, password):
        return jsonify({"error": "Wrong email or password"}), 401

    return jsonify(
        user_state(user, serializer.dumps({"uid": user.id}))
    )


@app.get("/api/auth/me")
@login_required()
def me():
    return jsonify(user_state(g.user))


# ---------- events: anyone can read ----------

@app.get("/api/events")
def list_events():

    q = request.args.get("q", "").lower()
    category = request.args.get("category", "All")

    events = Event.query.order_by(Event.date).all()

    return jsonify([
        e.to_dict() for e in events
        if (category == "All" or e.category == category)
        and q in f"{e.title} {e.club} {e.venue}".lower()
    ])


@app.get("/api/events/<int:event_id>")
def get_event(event_id):
    return jsonify(db.get_or_404(Event, event_id).to_dict())


# ---------- events: club admins only ----------

@app.post("/api/events")
@login_required("club_admin")
def create_event():

    data = request.get_json(silent=True) or {}

    missing = [
        k for k in ("title", "category", "date")
        if not str(data.get(k, "")).strip()
    ]

    if missing:
        return jsonify({
            "error": f"Missing fields: {', '.join(missing)}"
        }), 400

    if not valid_date(data["date"]):
        return jsonify({
            "error": "Date must be in YYYY-MM-DD format"
        }), 400

    event = Event(
        title=data["title"].strip(),
        category=data["category"],
        date=data["date"],
        club=g.user.club,
        created_by=g.user.id,
        time=data.get("time", ""),
        venue=data.get("venue", ""),
        description=data.get("description", ""),
        color=CATEGORY_COLORS.get(data["category"], "#E3E8F2")
    )

    db.session.add(event)
    db.session.commit()

    return jsonify(event.to_dict()), 201


@app.put("/api/events/<int:event_id>")
@login_required("club_admin")
def update_event(event_id):

    event = owned_event(event_id)
    data = request.get_json(silent=True) or {}

    missing = [
        k for k in ("title", "category", "date")
        if not str(data.get(k, "")).strip()
    ]

    if missing:
        return jsonify({
            "error": f"Missing fields: {', '.join(missing)}"
        }), 400

    if not valid_date(data["date"]):
        return jsonify({
            "error": "Date must be in YYYY-MM-DD format"
        }), 400

    event.title = data["title"].strip()
    event.category = data["category"]
    event.date = data["date"]
    event.time = data.get("time", "")
    event.venue = data.get("venue", "")
    event.description = data.get("description", "")
    event.color = CATEGORY_COLORS.get(data["category"], "#E3E8F2")

    db.session.commit()

    return jsonify(event.to_dict())


@app.post("/api/events/<int:event_id>/updates")
@login_required("club_admin")
def post_update(event_id):

    event = owned_event(event_id)

    message = str(
        (request.get_json(silent=True) or {}).get("message", "")
    ).strip()

    if not message:
        return jsonify({"error": "Message is required"}), 400

    event.updates.append(EventUpdate(message=message))
    notify_event(event, g.user.id, f"Update: {event.title}", message, "registered", commit=False)
    db.session.commit()

    return jsonify(event.to_dict()), 201


@app.delete("/api/events/<int:event_id>")
@login_required("club_admin")
def delete_event(event_id):

    event = owned_event(event_id)

    remove_image(event.image)

    db.session.delete(event)
    db.session.commit()

    return "", 204


@app.post("/api/events/<int:event_id>/image")
@login_required("club_admin")
def upload_image(event_id):

    event = owned_event(event_id)

    file = request.files.get("image")

    if not file or not file.filename:
        return jsonify({"error": "Choose a picture first"}), 400

    name = save_image(file)

    if not name:
        return jsonify({
            "error": "Only PNG, JPG, GIF or WEBP pictures are allowed"
        }), 400

    remove_image(event.image)

    event.image = name
    db.session.commit()

    return jsonify(event.to_dict()), 201


@app.get("/api/events/<int:event_id>/registrations")
@login_required("club_admin")
def event_registrations(event_id):

    event = owned_event(event_id)

    rows = (
        db.session.query(User, Registration)
        .join(Registration, Registration.user_id == User.id)
        .filter(Registration.event_id == event.id)
        .order_by(Registration.registered_at)
        .all()
    )

    return jsonify([
        {
            "name": u.name,
            "email": u.email,
            "registered_at": r.registered_at.strftime("%d %b %Y, %H:%M")
        }
        for u, r in rows
    ])


@app.get("/api/uploads/<path:filename>")
def get_upload(filename):
    return send_from_directory(UPLOAD_DIR, filename)


# ---------- registering and saving events ----------

def toggle_row(model, event_id, add):

    db.get_or_404(Event, event_id)

    row = model.query.filter_by(
        user_id=g.user.id,
        event_id=event_id
    ).first()

    if add and not row:
        db.session.add(
            model(user_id=g.user.id, event_id=event_id)
        )

    elif not add and row:
        db.session.delete(row)

    db.session.commit()

    return jsonify(user_state(g.user))


@app.post("/api/events/<int:event_id>/register")
@login_required()
def register_for_event(event_id):
    return toggle_row(Registration, event_id, True)


@app.delete("/api/events/<int:event_id>/register")
@login_required()
def cancel_registration(event_id):
    return toggle_row(Registration, event_id, False)


@app.post("/api/events/<int:event_id>/save")
@login_required()
def save_event(event_id):
    return toggle_row(SavedEvent, event_id, True)


@app.delete("/api/events/<int:event_id>/save")
@login_required()
def unsave_event(event_id):
    return toggle_row(SavedEvent, event_id, False)


# ---------- comments and community posts ----------

POST_KINDS = {
    "member": "I need a member",
    "team": "I am looking for a team",
    "question": "Question",
    "general": "General"
}


def can_delete(post, user):

    if user is None:
        return False

    root = post.parent or post
    owner = root.event.created_by if root.event else None

    return post.user_id == user.id or owner == user.id


def post_dict(post, viewer=None):

    root = post.parent or post
    owner = root.event.created_by if (
        root.event and root.kind == "comment"
    ) else None

    return {
        "id": post.id,
        "kind": post.kind,
        "body": post.body,
        "user_id": post.user_id,
        "author": post.author.name,
        "is_organizer": owner is not None and post.user_id == owner,
        "created_at": post.created_at.isoformat() + "Z",
        "event": {
            "id": post.event.id,
            "title": post.event.title
        } if post.event else None,
        "can_delete": can_delete(post, viewer),
        "replies": [
            post_dict(r, viewer) for r in post.replies
        ]
    }


@app.get("/api/events/<int:event_id>/comments")
def event_comments(event_id):

    db.get_or_404(Event, event_id)

    posts = (
        Post.query
        .filter_by(event_id=event_id, kind="comment")
        .order_by(Post.created_at.desc())
        .all()
    )

    viewer = current_user()

    return jsonify([
        post_dict(p, viewer) for p in posts
    ])


@app.get("/api/community")
def community():

    kind = request.args.get("kind", "")

    query = Post.query.filter(
        Post.kind.in_(list(POST_KINDS))
    )

    if kind in POST_KINDS:
        query = query.filter_by(kind=kind)

    viewer = current_user()

    return jsonify([
        post_dict(p, viewer)
        for p in query.order_by(Post.created_at.desc()).limit(100).all()
    ])


@app.post("/api/posts")
@login_required()
def create_post():

    data = request.get_json(silent=True) or {}

    body = str(data.get("body", "")).strip()

    if not body:
        return jsonify({"error": "Please write something first"}), 400

    if len(body) > 500:
        return jsonify({
            "error": "Please keep it under 500 characters"
        }), 400

    def as_int(value):
        try:
            return int(value)
        except (TypeError, ValueError):
            return None

    if data.get("parent_id"):

        parent = db.session.get(
            Post,
            as_int(data["parent_id"]) or 0
        )

        if not parent or parent.parent_id is not None:
            return jsonify({
                "error": "You can only reply to a post or comment"
            }), 400

        post = Post(
            user_id=g.user.id,
            parent_id=parent.id,
            kind="reply",
            body=body
        )

    else:

        kind = data.get("kind")
        event_id = as_int(data.get("event_id"))

        if kind != "comment" and kind not in POST_KINDS:
            return jsonify({
                "error": "Choose what kind of post this is"
            }), 400

        if kind == "comment" and not event_id:
            return jsonify({
                "error": "A comment must belong to an event"
            }), 400

        if event_id:
            db.get_or_404(Event, event_id)

        post = Post(
            user_id=g.user.id,
            event_id=event_id,
            kind=kind,
            body=body
        )

    db.session.add(post)
    db.session.commit()

    return jsonify(post_dict(post, g.user)), 201


@app.delete("/api/posts/<int:post_id>")
@login_required()
def delete_post(post_id):

    post = db.get_or_404(Post, post_id)

    if not can_delete(post, g.user):
        return jsonify({
            "error": "You can only delete your own posts"
        }), 403

    db.session.delete(post)
    db.session.commit()

    return "", 204


# ---------- assistant ----------

@app.post("/api/chat")
def chat():
    data = request.get_json(silent=True) or {}
    message = str(data.get("message", "")).strip()[:300]
    if not message:
        return jsonify({"reply": "Please type a question.", "mode": "basic"})
    if not chat_allowed(request.remote_addr):
        return jsonify({"error": "You are sending messages very fast. Please wait a moment."}), 429
    reply, mode = get_reply(message, data.get("history"), current_user())
    return jsonify({"reply": reply, "mode": mode})
# ---------- run application ----------

if __name__ == "__main__":
    app.run(debug=True, port=5000)


