import sqlite3
import pandas as pd

conn = sqlite3.connect('data/processed/ipl.db')
matches = pd.read_sql_query("SELECT season, COUNT(*) as count FROM matches GROUP BY season", conn)
print("Seasons and counts:\n", matches)
