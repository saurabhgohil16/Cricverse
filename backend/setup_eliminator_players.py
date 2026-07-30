import sys
import os
import uuid
from sqlalchemy import text

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from database.config import engine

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

with engine.begin() as conn:
    # Get team ids
    rr_team_id = conn.execute(text("SELECT id FROM teams WHERE name LIKE '%Rajasthan Royals%' LIMIT 1")).scalar()
    srh_team_id = conn.execute(text("SELECT id FROM teams WHERE name LIKE '%Sunrisers Hyderabad%' LIMIT 1")).scalar()

    # Helper to find or create player
    def get_or_create_player(name, team_id=None):
        if name == "Vaibhav Sooryavanshi":
            name = "Vaibhav Suryavanshi" # Use existing DB name
            
        row = conn.execute(text("SELECT id FROM players WHERE name = :name"), {"name": name}).first()
        if row:
            return row[0]
        
        # Try fuzzy match
        rows = conn.execute(text("SELECT id FROM players WHERE name LIKE :name"), {"name": f"%{name.split()[-1]}%"}).fetchall()
        if len(rows) == 1:
            return rows[0][0]
            
        new_id = uuid.uuid4().hex
        # Insert new player
        conn.execute(text("INSERT INTO players (id, name, registry_id) VALUES (:id, :name, :registry_id)"), {"id": new_id, "name": name, "registry_id": new_id})
        return new_id

    player_map = {}
    for p in rr_players:
        player_map[p] = get_or_create_player(p, rr_team_id)
    for p in srh_players:
        player_map[p] = get_or_create_player(p, srh_team_id)

# Dump the player map to verify
for p, pid in player_map.items():
    print(f"{p}: {pid}")
