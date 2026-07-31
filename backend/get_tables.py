from database.config import engine
from sqlalchemy import text
conn = engine.connect()
print([row[0] for row in conn.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()])
