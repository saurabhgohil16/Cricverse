import sqlite3
import uuid

# Expected RR Team
rr_players = [
    "Yashasvi Jaiswal", "Vaibhav Sooryavanshi", "Dhruv Jurel", "Riyan Parag", 
    "Donovan Ferreira", "Dasun Shanaka", "Ravindra Jadeja", "Jofra Archer", 
    "Nandre Burger", "Sushant Mishra", "Brijesh Sharma", "Yash Raj Punja"
]

# Expected SRH Team
srh_players = [
    "Abhishek Sharma", "Travis Head", "Ishan Kishan", "Ravichandran Smaran", 
    "Heinrich Klaasen", "Nitish Kumar Reddy", "Salil Arora", "Pat Cummins", 
    "Shivang Kumar", "Eshan Malinga", "Sakib Hussain", "Praful Hinge"
]

conn = sqlite3.connect('data/processed/ipl.db')
cursor = conn.cursor()

# Get team ids
cursor.execute("SELECT id FROM teams WHERE name LIKE '%Rajasthan Royals%' LIMIT 1")
rr_team_id = cursor.fetchone()[0]

cursor.execute("SELECT id FROM teams WHERE name LIKE '%Sunrisers Hyderabad%' LIMIT 1")
srh_team_id = cursor.fetchone()[0]

# Helper to find or create player
def get_or_create_player(name, team_id=None):
    if name == "Vaibhav Sooryavanshi":
        name = "Vaibhav Suryavanshi" # Use existing DB name
        
    cursor.execute("SELECT id FROM players WHERE name = ?", (name,))
    row = cursor.fetchone()
    if row:
        return row[0]
    
    # Try fuzzy match
    cursor.execute("SELECT id FROM players WHERE name LIKE ?", (f"%{name.split()[-1]}%",))
    rows = cursor.fetchall()
    if len(rows) == 1:
        return rows[0][0]
        
    new_id = uuid.uuid4().hex
    # Insert new player
    cursor.execute("INSERT INTO players (id, name, registry_id) VALUES (?, ?, ?)", (new_id, name, new_id))
    return new_id

player_map = {}
for p in rr_players:
    player_map[p] = get_or_create_player(p, rr_team_id)
for p in srh_players:
    player_map[p] = get_or_create_player(p, srh_team_id)

conn.commit()

# Dump the player map to verify
for p, pid in player_map.items():
    print(f"{p}: {pid}")

conn.close()
