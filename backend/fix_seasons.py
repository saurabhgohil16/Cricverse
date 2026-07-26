import sqlite3
db_path = 'data/processed/ipl.db'
conn = sqlite3.connect(db_path)
cursor = conn.cursor()
cursor.execute("UPDATE matches SET season = strftime('%Y', date)")
conn.commit()
print(f'Updated {cursor.rowcount} rows')
cursor.execute('SELECT season, MIN(date), MAX(date) FROM matches GROUP BY season ORDER BY season')
for row in cursor.fetchall():
    print(row)
conn.close()
