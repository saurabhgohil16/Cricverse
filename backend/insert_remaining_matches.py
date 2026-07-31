from database.config import engine
from sqlalchemy import text
import pandas as pd
import uuid

conn = engine.connect()

# Get team IDs
teams = pd.read_sql_query("SELECT id, name FROM teams", conn)
team_map = {row['name']: row['id'] for _, row in teams.iterrows()}
team_map['Royal Challengers Bangalore'] = team_map.get('Royal Challengers Bengaluru', None)
team_map['Kings XI Punjab'] = team_map.get('Punjab Kings', None)
team_map['Delhi Daredevils'] = team_map.get('Delhi Capitals', None)
team_map['Deccan Chargers'] = team_map.get('Deccan Chargers', None)

# Get venue IDs
venues = pd.read_sql_query("SELECT id, name FROM venues", conn)
venue_map = {row['name']: row['id'] for _, row in venues.iterrows()}
venue_map['Feroz Shah Kotla'] = venue_map.get('Arun Jaitley Stadium', list(venue_map.values())[0])
venue_map['Kingsmead'] = venue_map.get('Kingsmead', list(venue_map.values())[0])
venue_map['M.Chinnaswamy Stadium'] = venue_map.get('M Chinnaswamy Stadium', list(venue_map.values())[0])
venue_map['Eden Gardens'] = venue_map.get('Eden Gardens', list(venue_map.values())[0])

missing_matches = [
    {'season': '2008', 'date': '2008-05-22', 'team1': 'Delhi Capitals', 'team2': 'Kolkata Knight Riders', 'venue': 'Arun Jaitley Stadium', 'cricsheet_id': 'abandoned_2008_1'},
    {'season': '2009', 'date': '2009-04-21', 'team1': 'Mumbai Indians', 'team2': 'Rajasthan Royals', 'venue': 'Kingsmead', 'cricsheet_id': 'abandoned_2009_1'},
    {'season': '2009', 'date': '2009-04-25', 'team1': 'Chennai Super Kings', 'team2': 'Royal Challengers Bengaluru', 'venue': 'Kingsmead', 'cricsheet_id': 'abandoned_2009_2'},
    {'season': '2012', 'date': '2012-04-24', 'team1': 'Kolkata Knight Riders', 'team2': 'Deccan Chargers', 'venue': 'Eden Gardens', 'cricsheet_id': 'abandoned_2012_1'},
    {'season': '2012', 'date': '2012-04-25', 'team1': 'Royal Challengers Bengaluru', 'team2': 'Chennai Super Kings', 'venue': 'M Chinnaswamy Stadium', 'cricsheet_id': 'abandoned_2012_2'},
    {'season': '2015', 'date': '2015-04-26', 'team1': 'Kolkata Knight Riders', 'team2': 'Rajasthan Royals', 'venue': 'Eden Gardens', 'cricsheet_id': 'abandoned_2015_1'},
]

inserted_count = 0

for m in missing_matches:
    team1_id = team_map.get(m['team1'])
    team2_id = team_map.get(m['team2'])
    venue_id = venue_map.get(m['venue']) or list(venue_map.values())[0]
    
    if not team1_id or not team2_id:
        print(f"Skipping match {m['date']} due to missing team ID: {m['team1']} or {m['team2']}")
        continue

    m_id = uuid.uuid4().hex
    
    try:
        m_dict = {
            "p1": m_id, "p2": m['cricsheet_id'], "p3": m['season'], "p4": m['date'], "p5": 'T20', 
            "p6": venue_id, "p7": team1_id, "p8": team2_id, "p9": None, "p10": 0, "p11": 0, "p12": None
        }
        conn.execute(text('''
            INSERT INTO matches (id, cricsheet_id, season, date, match_type, venue_id, team1_id, team2_id, winner_id, win_by_runs, win_by_wickets, player_of_match_id)
            VALUES (:p1, :p2, :p3, :p4, :p5, :p6, :p7, :p8, :p9, :p10, :p11, :p12)
        '''), m_dict)
        inserted_count += 1
    except Exception as e:
        print(f"Error inserting {m['date']}: {e}")

conn.commit()
print(f"Successfully inserted {inserted_count} remaining abandoned matches.")

result = conn.execute(text("SELECT COUNT(*) FROM matches"))
print(f"New total matches in DB: {result.fetchone()[0]}")

conn.close()
