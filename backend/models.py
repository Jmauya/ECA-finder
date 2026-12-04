from datetime import datetime
from database import db


class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(20), default="student")
    club = db.Column(db.String(100), default="")
    interests = db.Column(db.String(255), default="")

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "email": self.email,
            "role": self.role,
            "club": self.club
        }


class Event(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(150), nullable=False)
    description = db.Column(db.Text, default="")
    category = db.Column(db.String(50), nullable=False)
    club = db.Column(db.String(100), nullable=False)
    date = db.Column(db.String(10), nullable=False)
    time = db.Column(db.String(20), default="")
    venue = db.Column(db.String(100), default="")
    color = db.Column(db.String(10), default="#E3E8F2")
    image = db.Column(db.String(200), default="")
    created_by = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=True)

    updates = db.relationship("EventUpdate", backref="event", cascade="all, delete-orphan")
    registrations = db.relationship("Registration", cascade="all, delete-orphan")
    saved_by = db.relationship("SavedEvent", cascade="all, delete-orphan")
    posts = db.relationship("Post", backref="event", cascade="all, delete-orphan")

    def to_dict(self):
        return {
            "id": self.id,
            "title": self.title,
            "description": self.description,
            "category": self.category,
            "club": self.club,
            "date": self.date,
            "time": self.time,
            "venue": self.venue,
            "color": self.color,
            "image": f"/api/uploads/{self.image}" if self.image else "",
            "created_by": self.created_by,
            "registered_count": len(self.registrations),
            "saved_count": len(self.saved_by),
            "updates": [u.message for u in self.updates]
        }


class Notification(db.Model):
    """One row per recipient. Rows sent together share a batch id."""
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False, index=True)
    sender_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=True)
    event_id = db.Column(db.Integer, db.ForeignKey("event.id"), nullable=True)
    batch = db.Column(db.String(32), index=True)
    audience = db.Column(db.String(20), default="registered")
    title = db.Column(db.String(120), nullable=False)
    body = db.Column(db.Text, default="")
    is_read = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "title": self.title,
            "body": self.body,
            "event_id": self.event_id,
            "is_read": bool(self.is_read),
            "created_at": self.created_at.isoformat() + "Z",
        }


class Post(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False)
    event_id = db.Column(db.Integer, db.ForeignKey("event.id"), nullable=True)
    parent_id = db.Column(db.Integer, db.ForeignKey("post.id"), nullable=True)
    kind = db.Column(db.String(20), nullable=False)
    body = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    author = db.relationship("User")
    replies = db.relationship(
        "Post",
        cascade="all, delete-orphan",
        order_by="Post.created_at",
        backref=db.backref("parent", remote_side=[id])
    )


class EventUpdate(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    event_id = db.Column(db.Integer, db.ForeignKey("event.id"), nullable=False)
    message = db.Column(db.Text, nullable=False)
    posted_at = db.Column(db.DateTime, default=datetime.utcnow)


class Registration(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False)
    event_id = db.Column(db.Integer, db.ForeignKey("event.id"), nullable=False)
    registered_at = db.Column(db.DateTime, default=datetime.utcnow)

    __table_args__ = (
        db.UniqueConstraint("user_id", "event_id"),
    )


class SavedEvent(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False)
    event_id = db.Column(db.Integer, db.ForeignKey("event.id"), nullable=False)

    __table_args__ = (
        db.UniqueConstraint("user_id", "event_id"),
    )