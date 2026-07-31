from database.config import engine
from sqlalchemy import text
import pandas as pd

conn = engine.connect()
matches_2024 = pd.read_sql_query("SELECT id, cricsheet_id, date, team1_id, team2_id, venue_id FROM matches WHERE season = '2024' ORDER BY date", conn)
print(f"Total 2024 matches: {len(matches_2024)}")

teams_df = pd.read_sql_query("SELECT id, name FROM teams", conn)
teams_map = dict(zip(teams_df.id, teams_df.name))

for i, row in matches_2024.iterrows():
    team1 = teams_map.get(row['team1_id'], 'Unknown')
    team2 = teams_map.get(row['team2_id'], 'Unknown')
    print(f"{i+1}: {row['date']} - {team1} vs {team2} (cric_id: {row['cricsheet_id']})")
