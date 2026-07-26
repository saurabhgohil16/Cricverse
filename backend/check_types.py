import sqlite3
import pandas as pd

conn = sqlite3.connect('data/processed/ipl.db')
print(pd.read_sql_query("SELECT season, date, match_type FROM matches WHERE match_type != 'T20'", conn))
