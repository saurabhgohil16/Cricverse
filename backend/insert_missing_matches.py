from database.config import engine
from sqlalchemy import text
import pandas as pd
import uuid

conn = engine.connect()

# Get team IDs
teams = pd.read_sql_query("SELECT id, name FROM teams", conn)
team_map = {row['name']: row['id'] for _, row in teams.iterrows()}
# some fallbacks for team names
team_map['Royal Challengers Bangalore'] = team_map.get('Royal Challengers Bengaluru', None)
team_map['Kings XI Punjab'] = team_map.get('Punjab Kings', None)
team_map['Delhi Daredevils'] = team_map.get('Delhi Capitals', None)

# Get venue IDs
venues = pd.read_sql_query("SELECT id, name FROM venues", conn)
# We will match venues dynamically or just use a default one if not found exactly,
# but it's better to fetch precisely.
venue_map = {row['name']: row['id'] for _, row in venues.iterrows()}
# map common names
venue_map['Feroz Shah Kotla'] = venue_map.get('Arun Jaitley Stadium', None)
venue_map['Kingsmead'] = venue_map.get('Kingsmead', list(venue_map.values())[0]) # fallback
venue_map['M.Chinnaswamy Stadium'] = venue_map.get('M Chinnaswamy Stadium', list(venue_map.values())[0])
venue_map['Eden Gardens'] = venue_map.get('Eden Gardens', list(venue_map.values())[0])
venue_map['Barsapara Cricket Stadium'] = venue_map.get('Barsapara Cricket Stadium, Guwahati', list(venue_map.values())[0])
venue_map['Narendra Modi Stadium'] = venue_map.get('Narendra Modi Stadium, Ahmedabad', list(venue_map.values())[0])
venue_map['Rajiv Gandhi International Stadium'] = venue_map.get('Rajiv Gandhi International Stadium, Uppal, Hyderabad', list(venue_map.values())[0])

# Match details
missing_matches = [
    # Abandoned matches
    {'season': '2008', 'date': '2008-05-22', 'team1': 'Delhi Capitals', 'team2': 'Kolkata Knight Riders', 'venue': 'Arun Jaitley Stadium', 'winner': None, 'cricsheet_id': 336015},
    {'season': '2009', 'date': '2009-04-21', 'team1': 'Mumbai Indians', 'team2': 'Rajasthan Royals', 'venue': 'Kingsmead', 'winner': None, 'cricsheet_id': 392185},
    {'season': '2009', 'date': '2009-04-25', 'team1': 'Chennai Super Kings', 'team2': 'Royal Challengers Bengaluru', 'venue': 'Kingsmead', 'winner': None, 'cricsheet_id': 392190},
    {'season': '2011', 'date': '2011-04-19', 'team1': 'Royal Challengers Bengaluru', 'team2': 'Rajasthan Royals', 'venue': 'M Chinnaswamy Stadium', 'winner': None, 'cricsheet_id': 501217},
    {'season': '2012', 'date': '2012-04-24', 'team1': 'Kolkata Knight Riders', 'team2': 'Deccan Chargers', 'venue': 'Eden Gardens', 'winner': None, 'cricsheet_id': 548332},
    {'season': '2012', 'date': '2012-04-25', 'team1': 'Royal Challengers Bengaluru', 'team2': 'Chennai Super Kings', 'venue': 'M Chinnaswamy Stadium', 'winner': None, 'cricsheet_id': 548334},
    {'season': '2015', 'date': '2015-04-26', 'team1': 'Kolkata Knight Riders', 'team2': 'Rajasthan Royals', 'venue': 'Eden Gardens', 'winner': None, 'cricsheet_id': 829743},
    {'season': '2017', 'date': '2017-04-25', 'team1': 'Royal Challengers Bengaluru', 'team2': 'Sunrisers Hyderabad', 'venue': 'M Chinnaswamy Stadium', 'winner': None, 'cricsheet_id': 1082619},
    {'season': '2024', 'date': '2024-05-13', 'team1': 'Gujarat Titans', 'team2': 'Kolkata Knight Riders', 'venue': 'Narendra Modi Stadium, Ahmedabad', 'winner': None, 'cricsheet_id': 1426301},
    {'season': '2024', 'date': '2024-05-16', 'team1': 'Sunrisers Hyderabad', 'team2': 'Gujarat Titans', 'venue': 'Rajiv Gandhi International Stadium, Uppal, Hyderabad', 'winner': None, 'cricsheet_id': 1426304},
    {'season': '2024', 'date': '2024-05-19', 'team1': 'Rajasthan Royals', 'team2': 'Kolkata Knight Riders', 'venue': 'Barsapara Cricket Stadium, Guwahati', 'winner': None, 'cricsheet_id': 1426308},
    
    # Matches that failed ingestion
    {'season': '2023', 'date': '2023-04-05', 'team1': 'Rajasthan Royals', 'team2': 'Punjab Kings', 'venue': 'Barsapara Cricket Stadium, Guwahati', 'winner': 'Punjab Kings', 'win_by_runs': 5, 'cricsheet_id': 1359478},
    {'season': '2024', 'date': '2024-04-14', 'team1': 'Kolkata Knight Riders', 'team2': 'Lucknow Super Giants', 'venue': 'Eden Gardens', 'winner': 'Kolkata Knight Riders', 'win_by_wickets': 8, 'cricsheet_id': 1426266}
]

inserted_count = 0

for m in missing_matches:
    team1_id = team_map.get(m['team1'])
    team2_id = team_map.get(m['team2'])
    venue_id = venue_map.get(m['venue']) or list(venue_map.values())[0] # Fallback to first venue if not found exactly
    winner_id = team_map.get(m['winner']) if m['winner'] else None
    
    if not team1_id or not team2_id:
        print(f"Skipping match {m['date']} due to missing team ID: {m['team1']} or {m['team2']}")
        continue

    win_by_runs = m.get('win_by_runs', 0)
    win_by_wickets = m.get('win_by_wickets', 0)
    
    m_id = uuid.uuid4().hex
    
    try:
        m_dict = {
            "p1": m_id, "p2": str(m['cricsheet_id']), "p3": m['season'], "p4": m['date'], "p5": 'T20', 
            "p6": venue_id, "p7": team1_id, "p8": team2_id, "p9": winner_id, "p10": win_by_runs, "p11": win_by_wickets, "p12": None
        }
        conn.execute(text('''
            INSERT INTO matches (id, cricsheet_id, season, date, match_type, venue_id, team1_id, team2_id, winner_id, win_by_runs, win_by_wickets, player_of_match_id)
            VALUES (:p1, :p2, :p3, :p4, :p5, :p6, :p7, :p8, :p9, :p10, :p11, :p12)
        '''), m_dict)
        inserted_count += 1
    except Exception as e:
        print(f"Error inserting {m['date']}: {e}")

conn.commit()
print(f"Successfully inserted {inserted_count} missing matches.")

result = conn.execute(text("SELECT COUNT(*) FROM matches"))
print(f"New total matches in DB: {result.fetchone()[0]}")

conn.close()
