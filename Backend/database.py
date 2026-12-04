
import os
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()

DATABASE_URI = "sqlite:///eca_finder.db"


def init_db(app):
    app.config["SQLALCHEMY_DATABASE_URI"] = DATABASE_URI
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

    db.init_app(app)

    with app.app_context():
        db.create_all()

        from sqlalchemy import inspect, text

        inspector = inspect(db.engine)

        if "user" in inspector.get_table_names():
            columns = [column["name"] for column in inspector.get_columns("user")]

            if "club" not in columns:
                db.session.execute(
                    text("ALTER TABLE user ADD COLUMN club VARCHAR(100) DEFAULT ''")
                )

            if "interests" not in columns:
                db.session.execute(
                    text("ALTER TABLE user ADD COLUMN interests VARCHAR(255) DEFAULT ''")
                )

            db.session.commit()
