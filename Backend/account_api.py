"""Forgot password, reset password, profile edit and change password.

Wire-up in app.py (next to register_admin_api):
    from account_api import register_account_api
    register_account_api(app, login_required, load_secret())
"""
import os

from flask import g, jsonify, request
from itsdangerous import BadSignature, URLSafeTimedSerializer
from werkzeug.security import check_password_hash, generate_password_hash

from database import db
from models import User

RESET_MAX_AGE = 3600  # reset links work for 1 hour
FRONTEND_URL = os.environ.get("FRONTEND_URL", "http://localhost:5173")
BAD_LINK = "This reset link is invalid or has expired. Please ask for a new one."


def register_account_api(app, login_required, secret):
    resets = URLSafeTimedSerializer(secret, salt="password-reset")

    @app.post("/api/auth/forgot")
    def forgot_password():
        email = str((request.get_json(silent=True) or {}).get("email", "")).strip().lower()
        user = User.query.filter_by(email=email).first()
        if user:
            # "h" ties the link to the current password, so it stops working once used
            token = resets.dumps({"uid": user.id, "h": user.password_hash[-10:]})
            # No email server yet, so the link is printed in this terminal.
            print(f"\n=== PASSWORD RESET for {email} ===\n{FRONTEND_URL}/reset?token={token}\n(valid for 1 hour)\n", flush=True)
        # same answer whether or not the email exists, so nobody can probe for accounts
        return jsonify({"message": "If that email has an account, a reset link is on its way."})

    @app.post("/api/auth/reset")
    def reset_password():
        d = request.get_json(silent=True) or {}
        password = str(d.get("password", ""))
        if len(password) < 6:
            return jsonify({"error": "Password must be at least 6 characters"}), 400
        try:
            data = resets.loads(str(d.get("token", "")), max_age=RESET_MAX_AGE)
        except BadSignature:
            return jsonify({"error": BAD_LINK}), 400
        user = db.session.get(User, data.get("uid"))
        if not user or user.password_hash[-10:] != data.get("h"):
            return jsonify({"error": BAD_LINK}), 400
        user.password_hash = generate_password_hash(password)
        db.session.commit()
        return jsonify({"message": "Password updated. You can log in now."})

    @app.patch("/api/auth/profile")
    @login_required()
    def update_profile():
        name = str((request.get_json(silent=True) or {}).get("name", "")).strip()
        if not name or len(name) > 100:
            return jsonify({"error": "Please enter your name (up to 100 characters)"}), 400
        g.user.name = name
        db.session.commit()
        return jsonify({"user": g.user.to_dict()})

    @app.post("/api/auth/password")
    @login_required()
    def change_password():
        d = request.get_json(silent=True) or {}
        if not check_password_hash(g.user.password_hash, str(d.get("current_password", ""))):
            return jsonify({"error": "Your current password is not correct"}), 400
        new = str(d.get("new_password", ""))
        if len(new) < 6:
            return jsonify({"error": "New password must be at least 6 characters"}), 400
        g.user.password_hash = generate_password_hash(new)
        db.session.commit()
        return jsonify({"message": "Password changed."})