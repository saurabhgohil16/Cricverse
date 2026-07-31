from database.config import engine
from sqlalchemy import text
import pandas as pd

conn = engine.connect()
matches = pd.read_sql_query("SELECT season, COUNT(*) as count FROM matches GROUP BY season", conn)
print("Seasons and counts:\n", matches)
