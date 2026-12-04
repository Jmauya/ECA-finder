from sqlalchemy import inspect, text
from app import app, db

with app.app_context():
  cols = [c["name"] for c in inspect(db.engine).get_columns("event")]
  print("Database:", db.engine.url.database)
  if "image" not in cols:
    db.session.execute(
        text("ALTER TABLE event ADD COLUMN image VARCHAR(200) DEFAULT ''")
    )
    db.session.commit()
    print("Fixed: event.image added")
  else:
    print("event.image already exists")