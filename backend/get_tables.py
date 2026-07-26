import sqlite3
conn = sqlite3.connect('data/processed/ipl.db')
print([row[0] for row in conn.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()])
