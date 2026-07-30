import sys
import os
from sqlalchemy import text

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from database.config import engine

def check_squad():
    with engine.begin() as conn:
        # Get latest season for team
        latest_season = conn.execute(text("""
            SELECT MAX(season) FROM matches 
            WHERE team1_id = (SELECT id FROM teams WHERE name='Chennai Super Kings') 
            OR team2_id = (SELECT id FROM teams WHERE name='Chennai Super Kings')
        """)).scalar()
        
        # Get players who batted or bowled for CSK in that season
        players = conn.execute(text("""
            SELECT DISTINCT p.id, p.name 
            FROM deliveries d
            JOIN players p ON p.id = d.batter_id
            JOIN matches m ON d.match_id = m.id
            WHERE d.batting_team_id = (SELECT id FROM teams WHERE name='Chennai Super Kings')
            AND m.season = :latest_season
            UNION
            SELECT DISTINCT p.id, p.name 
            FROM deliveries d
            JOIN players p ON p.id = d.bowler_id
            JOIN matches m ON d.match_id = m.id
            WHERE d.bowling_team_id = (SELECT id FROM teams WHERE name='Chennai Super Kings')
            AND m.season = :latest_season
        """), {"latest_season": latest_season}).fetchall()
        
        print(f"Season: {latest_season}, Players: {len(players)}")
        for p in players:
            print(p[1])

if __name__ == "__main__":
    check_squad()
