from database.config import engine
from sqlalchemy import text
import pandas as pd

conn = engine.connect()

for season in ['2008', '2010', '2011', '2023', '2024']:
    print(f"\n--- Season {season} ---")
    df = pd.read_sql_query(f"""
        SELECT m.id, m.date, t1.name as team1, t2.name as team2 
        FROM matches m
        JOIN teams t1 ON m.team1_id = t1.id
        JOIN teams t2 ON m.team2_id = t2.id
        WHERE m.season = '{season}'
        ORDER BY m.date DESC LIMIT 4
    """, conn)
    print(df)
