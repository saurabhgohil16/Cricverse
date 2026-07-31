from database.config import engine
from sqlalchemy import text
import pandas as pd

conn = engine.connect()
print(pd.read_sql_query("SELECT season, date, match_type FROM matches WHERE match_type != 'T20'", conn))
