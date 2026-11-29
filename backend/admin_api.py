"""Admin analytics, advanced event search and the notification centre.

Wire-up in app.py (after login_required and current_user are defined):
    from admin_api import register_admin_api, notify_event
    register_admin_api(app, login_required, current_user)
"""
import uuid
from collections import Counter
from datetime import datetime, timedelta

from flask import Blueprint, g, jsonify, request
from sqlalchemy import or_

from database import db
from models import Event, Notification, Registration, User

AUDIENCES = ("registered", "interested", "both", "everyone")


def today():
    return datetime.utcnow().strftime("%Y-%m-%d")


def audience_ids(event, audience):
    ids = set()
    if audience in ("registered", "both"):
        ids |= {r.user_id for r in event.registrations}
    if audience in ("interested", "both"):
        ids |= {s.user_id for s in event.saved_by}
    if audience == "everyone":
        ids |= {u.id for u in User.query.filter_by(role="student")}
    return ids


def notify_event(event, sender_id, title, body, audience="registered", commit=True):
    """Create one notification per recipient. Returns how many students got it."""
    ids = audience_ids(event, audience) - {sender_id}
    batch = uuid.uuid4().hex
    db.session.add_all([
        Notification(user_id=uid, sender_id=sender_id, event_id=event.id,
                     batch=batch, audience=audience, title=title, body=body)
        for uid in ids
    ])
    if commit:
        db.session.commit()
    return len(ids)


def register_admin_api(app, login_required, current_user):
    bp = Blueprint("admin_api", __name__)

    # ---------- analytics ----------
    @bp.get("/api/admin/analytics")
    @login_required("club_admin")
    def analytics():
        days = min(max(request.args.get("days", 14, type=int), 7), 90)
        events = Event.query.filter_by(created_by=g.user.id).all()
        ids = [e.id for e in events]
        regs = Registration.query.filter(Registration.event_id.in_(ids)).all() if ids else []

        now = datetime.utcnow().date()
        first = now - timedelta(days=days - 1)
        per_day = Counter(r.registered_at.date() for r in regs if r.registered_at)
        trend = [
            {"date": (first + timedelta(days=i)).isoformat(),
             "count": per_day.get(first + timedelta(days=i), 0)}
            for i in range(days)
        ]
        last7 = sum(c for d, c in per_day.items() if d > now - timedelta(days=7))
        prev7 = sum(c for d, c in per_day.items() if now - timedelta(days=14) < d <= now - timedelta(days=7))

        t = today()
        soon = (datetime.utcnow() + timedelta(days=7)).strftime("%Y-%m-%d")
        rows = [{
            "id": e.id, "title": e.title, "category": e.category, "date": e.date,
            "registered": len(e.registrations), "saved": len(e.saved_by),
            "upcoming": e.date >= t,
        } for e in events]

        cats = {}
        for r in rows:
            c = cats.setdefault(r["category"], {"category": r["category"], "events": 0, "registered": 0, "saved": 0})
            c["events"] += 1
            c["registered"] += r["registered"]
            c["saved"] += r["saved"]

        return jsonify({
            "kpis": {
                "events": len(rows),
                "upcoming": sum(1 for r in rows if r["upcoming"]),
                "registrations": len(regs),
                "interested": sum(r["saved"] for r in rows),
                "students": len({r.user_id for r in regs}),
                "avg_per_event": round(len(regs) / len(rows), 1) if rows else 0,
                "last7": last7,
                "prev7": prev7,
            },
            "trend": trend,
            "categories": sorted(cats.values(), key=lambda c: -c["registered"]),
            "top_events": sorted(rows, key=lambda r: (-r["registered"], r["date"]))[:8],
            "attention": [r for r in rows if t <= r["date"] <= soon and r["registered"] < 3],
        })

    # ---------- advanced event search ----------
    @bp.get("/api/events/search")
    def search_events():
        a = request.args
        q = Event.query
        text = a.get("q", "").strip()
        if text:
            like = f"%{text}%"
            q = q.filter(or_(Event.title.ilike(like), Event.description.ilike(like),
                             Event.club.ilike(like), Event.venue.ilike(like)))
        cats = [c for c in a.get("category", "").split(",") if c and c != "All"]
        if cats:
            q = q.filter(Event.category.in_(cats))
        if a.get("club"):
            q = q.filter(Event.club.ilike(f"%{a['club'].strip()}%"))
        if a.get("from"):
            q = q.filter(Event.date >= a["from"])
        if a.get("to"):
            q = q.filter(Event.date <= a["to"])
        if a.get("status") == "upcoming":
            q = q.filter(Event.date >= today())
        elif a.get("status") == "past":
            q = q.filter(Event.date < today())
        if a.get("mine") == "1":
            user = current_user()
            if not user:
                return jsonify({"error": "Please log in first"}), 401
            q = q.filter(Event.created_by == user.id)

        events = q.all()
        min_reg = a.get("min_reg", type=int)
        max_reg = a.get("max_reg", type=int)
        if min_reg is not None:
            events = [e for e in events if len(e.registrations) >= min_reg]
        if max_reg is not None:
            events = [e for e in events if len(e.registrations) <= max_reg]

        sort = a.get("sort", "date")
        if sort == "popular":
            events.sort(key=lambda e: -len(e.registrations))
        elif sort == "interest":
            events.sort(key=lambda e: -len(e.saved_by))
        else:
            events.sort(key=lambda e: e.date, reverse=(sort == "date_desc"))

        return jsonify([e.to_dict() for e in events[:100]])

    # ---------- notifications: every logged-in user ----------
    @bp.get("/api/notifications")
    @login_required()
    def my_notifications():
        base = Notification.query.filter_by(user_id=g.user.id)
        items = base.order_by(Notification.created_at.desc()).limit(30).all()
        return jsonify({
            "unread": base.filter_by(is_read=False).count(),
            "items": [n.to_dict() for n in items],
        })

    @bp.post("/api/notifications/read")
    @login_required()
    def mark_read():
        ids = (request.get_json(silent=True) or {}).get("ids") or []
        q = Notification.query.filter_by(user_id=g.user.id, is_read=False)
        if ids:
            q = q.filter(Notification.id.in_(ids))
        q.update({"is_read": True}, synchronize_session=False)
        db.session.commit()
        return jsonify({"ok": True})

    # ---------- notifications: club admins ----------
    @bp.post("/api/admin/notifications")
    @login_required("club_admin")
    def send_notification():
        d = request.get_json(silent=True) or {}
        title = str(d.get("title", "")).strip()[:120]
        body = str(d.get("body", "")).strip()
        audience = d.get("audience", "registered")
        try:
            event = db.get_or_404(Event, int(d.get("event_id")))
        except (TypeError, ValueError):
            return jsonify({"error": "Choose an event"}), 400
        if event.created_by != g.user.id:
            return jsonify({"error": "You can only notify students about your own events"}), 403
        if not title or not body:
            return jsonify({"error": "Title and message are required"}), 400
        if audience not in AUDIENCES:
            return jsonify({"error": "Unknown audience"}), 400
        sent = notify_event(event, g.user.id, title, body, audience)
        if sent == 0:
            return jsonify({"error": "No students match this audience yet"}), 400
        return jsonify({"sent": sent}), 201

    @bp.get("/api/admin/notifications")
    @login_required("club_admin")
    def sent_notifications():
        rows = (Notification.query.filter_by(sender_id=g.user.id)
                .order_by(Notification.created_at.desc()).limit(500).all())
        batches, titles = {}, {}
        for n in rows:
            b = batches.setdefault(n.batch, {
                "batch": n.batch, "title": n.title, "body": n.body, "audience": n.audience,
                "event_id": n.event_id, "created_at": n.created_at.isoformat() + "Z",
                "recipients": 0, "read": 0,
            })
            b["recipients"] += 1
            b["read"] += 1 if n.is_read else 0
        for b in batches.values():
            if b["event_id"] not in titles:
                ev = db.session.get(Event, b["event_id"])
                titles[b["event_id"]] = ev.title if ev else "Deleted event"
            b["event_title"] = titles[b["event_id"]]
        return jsonify(list(batches.values())[:30])

    app.register_blueprint(bp)
