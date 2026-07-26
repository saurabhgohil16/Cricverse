import sqlite3
import pandas as pd

conn = sqlite3.connect('data/processed/ipl.db')
cursor = conn.cursor()
cursor.execute("UPDATE matches SET match_type = 'Qualifier 2' WHERE date = '2026-05-29' AND season = '2026'")
cursor.execute("UPDATE matches SET match_type = 'Qualifier 1' WHERE date = '2026-05-26' AND season = '2026'")
conn.commit()
conn.close()
