import sys, os
sys.path.append('d:/Coding/IPL ML Project/ipl-analysis/backend')
from database.config import SessionLocal
from sqlalchemy import text
import pandas as pd
import json

db = SessionLocal()
try:
    count_query = """SELECT COUNT(m.id) as total FROM matches m
    JOIN teams t1 ON m.team1_id = t1.id
    JOIN teams t2 ON m.team2_id = t2.id
    JOIN venues v ON m.venue_id = v.id
    LEFT JOIN teams tw ON m.toss_winner_id = tw.id
    LEFT JOIN teams w ON m.winner_id = w.id
    LEFT JOIN players p ON m.player_of_match_id = p.id"""
    
    total = pd.read_sql(text(count_query), db.connection()).iloc[0]['total']
    print(f'Total matches: {total}')
    
    select_cols = '''
        m.id, m.date, m.season, m.match_type,
        t1.name as team1_name, t2.name as team2_name,
        v.name as venue_name, v.city,
        tw.name as toss_winner, m.toss_decision,
        w.name as winner, m.win_by_runs, m.win_by_wickets,
        p.name as player_of_match
    '''
    
    select_query = f'''SELECT {select_cols} FROM matches m
    JOIN teams t1 ON m.team1_id = t1.id
    JOIN teams t2 ON m.team2_id = t2.id
    JOIN venues v ON m.venue_id = v.id
    LEFT JOIN teams tw ON m.toss_winner_id = tw.id
    LEFT JOIN teams w ON m.winner_id = w.id
    LEFT JOIN players p ON m.player_of_match_id = p.id
    ORDER BY m.date DESC LIMIT 5'''
    
    df = pd.read_sql(text(select_query), db.connection())
    print(df.head())
    
    try:
        j = df.to_json(orient='records', date_format='iso')
        json.loads(j)
        print('JSON OK')
    except Exception as e:
        print(f'JSON Error: {e}')
except Exception as e:
    print(f'DB Error: {e}')
finally:
    db.close()
