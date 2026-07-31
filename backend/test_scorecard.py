from database.config import engine
from sqlalchemy import text
import pandas as pd
from sqlalchemy import create_engine

engine = create_engine('sqlite:///data/processed/ipl.db')
match_id = '9182ed95bc1d4f45920681ff32953688'

try:
    with engine.connect() as conn:
        deliveries = pd.read_sql(f"""
            SELECT d.*, 
                   pb.name as batter_name, 
                   pbo.name as bowler_name,
                   pd.name as player_dismissed_name,
                   t1.name as batting_team_name,
                   t2.name as bowling_team_name
            FROM deliveries d
            LEFT JOIN players pb ON d.batter_id = pb.id
            LEFT JOIN players pbo ON d.bowler_id = pbo.id
            LEFT JOIN players pd ON d.player_dismissed_id = pd.id
            LEFT JOIN teams t1 ON d.batting_team_id = t1.id
            LEFT JOIN teams t2 ON d.bowling_team_id = t2.id
            WHERE d.match_id = '{match_id}'
            ORDER BY d.inning, d.over, d.ball
        """, conn)
        
        for inning in [1, 2]:
            inning_data = deliveries[deliveries['inning'] == inning]
            
            # Group by batter
            batting_group = inning_data.groupby(['batting_team_name', 'batter_name']).agg(
                runs=('batter_runs', 'sum'),
                balls=('ball', 'count'),
                fours=('batter_runs', lambda x: (x == 4).sum()),
                sixes=('batter_runs', lambda x: (x == 6).sum()),
            ).reset_index()
            print("Batting Group:", batting_group)
            
except Exception as e:
    import traceback
    traceback.print_exc()
