import pandas as pd
from sqlalchemy import text
import sys
import os

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from database.config import engine

with engine.begin() as conn:
    seasons = [str(y) for y in range(2008, 2027)]
    
    for season in seasons:
        if season == '2026':
            continue # 2026 already has Final and Eliminator correctly marked
            
        df = pd.read_sql_query(text("""
            SELECT m.id, m.date
            FROM matches m
            WHERE m.season = :season
            ORDER BY m.date DESC LIMIT 4
        """), conn, params={"season": season})
        
        ids = df['id'].tolist()
        
        update_query = text("UPDATE matches SET match_type = :match_type WHERE id = :id")
        
        if season in ['2008', '2009']:
            # 3 playoffs
            conn.execute(update_query, {"match_type": 'Final', "id": ids[0]})
            conn.execute(update_query, {"match_type": 'Semi-final', "id": ids[1]})
            conn.execute(update_query, {"match_type": 'Semi-final', "id": ids[2]})
        elif season == '2010':
            conn.execute(update_query, {"match_type": 'Final', "id": ids[0]})
            conn.execute(update_query, {"match_type": '3rd Place Playoff', "id": ids[1]})
            conn.execute(update_query, {"match_type": 'Semi-final', "id": ids[2]})
            conn.execute(update_query, {"match_type": 'Semi-final', "id": ids[3]})
        else:
            # 2011 to 2025
            conn.execute(update_query, {"match_type": 'Final', "id": ids[0]})
            conn.execute(update_query, {"match_type": 'Qualifier 2', "id": ids[1]})
            conn.execute(update_query, {"match_type": 'Eliminator', "id": ids[2]})
            conn.execute(update_query, {"match_type": 'Qualifier 1', "id": ids[3]})
            
    print("Successfully updated playoff match types.")
