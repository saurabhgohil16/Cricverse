from database.config import engine
from sqlalchemy import text
import pandas as pd

conn = engine.connect()
cursor = conn.cursor()
cursor.execute("UPDATE matches SET match_type = 'Qualifier 2' WHERE date = '2026-05-29' AND season = '2026'")
cursor.execute("UPDATE matches SET match_type = 'Qualifier 1' WHERE date = '2026-05-26' AND season = '2026'")
conn.commit()
conn.close()
