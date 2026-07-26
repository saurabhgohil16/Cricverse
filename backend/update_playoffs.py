import sqlite3
import pandas as pd

conn = sqlite3.connect('data/processed/ipl.db')
cursor = conn.cursor()

seasons = [str(y) for y in range(2008, 2027)]

for season in seasons:
    if season == '2026':
        continue # 2026 already has Final and Eliminator correctly marked
        
    df = pd.read_sql_query(f"""
        SELECT m.id, m.date
        FROM matches m
        WHERE m.season = '{season}'
        ORDER BY m.date DESC LIMIT 4
    """, conn)
    
    ids = df['id'].tolist()
    
    if season in ['2008', '2009']:
        # 3 playoffs
        cursor.execute("UPDATE matches SET match_type = 'Final' WHERE id = ?", (ids[0],))
        cursor.execute("UPDATE matches SET match_type = 'Semi-final' WHERE id = ?", (ids[1],))
        cursor.execute("UPDATE matches SET match_type = 'Semi-final' WHERE id = ?", (ids[2],))
    elif season == '2010':
        cursor.execute("UPDATE matches SET match_type = 'Final' WHERE id = ?", (ids[0],))
        cursor.execute("UPDATE matches SET match_type = '3rd Place Playoff' WHERE id = ?", (ids[1],))
        cursor.execute("UPDATE matches SET match_type = 'Semi-final' WHERE id = ?", (ids[2],))
        cursor.execute("UPDATE matches SET match_type = 'Semi-final' WHERE id = ?", (ids[3],))
    else:
        # 2011 to 2025
        cursor.execute("UPDATE matches SET match_type = 'Final' WHERE id = ?", (ids[0],))
        cursor.execute("UPDATE matches SET match_type = 'Qualifier 2' WHERE id = ?", (ids[1],))
        cursor.execute("UPDATE matches SET match_type = 'Eliminator' WHERE id = ?", (ids[2],))
        cursor.execute("UPDATE matches SET match_type = 'Qualifier 1' WHERE id = ?", (ids[3],))

conn.commit()
print("Successfully updated playoff match types.")
conn.close()
