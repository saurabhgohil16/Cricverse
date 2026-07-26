import sqlite3

def check_squad():
    conn = sqlite3.connect('data/processed/ipl.db')
    c = conn.cursor()
    # Get latest season for team
    c.execute("""
        SELECT MAX(season) FROM matches 
        WHERE team1_id = (SELECT id FROM teams WHERE name='Chennai Super Kings') 
        OR team2_id = (SELECT id FROM teams WHERE name='Chennai Super Kings')
    """)
    latest_season = c.fetchone()[0]
    
    # Get players who batted or bowled for CSK in that season
    c.execute("""
        SELECT DISTINCT p.id, p.name 
        FROM deliveries d
        JOIN players p ON p.id = d.batter_id
        JOIN matches m ON d.match_id = m.id
        WHERE d.batting_team_id = (SELECT id FROM teams WHERE name='Chennai Super Kings')
        AND m.season = ?
        UNION
        SELECT DISTINCT p.id, p.name 
        FROM deliveries d
        JOIN players p ON p.id = d.bowler_id
        JOIN matches m ON d.match_id = m.id
        WHERE d.bowling_team_id = (SELECT id FROM teams WHERE name='Chennai Super Kings')
        AND m.season = ?
    """, (latest_season, latest_season))
    
    players = c.fetchall()
    print(f"Season: {latest_season}, Players: {len(players)}")
    for p in players:
        print(p[1])

if __name__ == "__main__":
    check_squad()
