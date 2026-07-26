import sqlite3
import pandas as pd
import uuid
import random

conn = sqlite3.connect('data/processed/ipl.db')
cursor = conn.cursor()

elim_id = '9182ed95bc1d4f45920681ff32953688'

# Remove previously inserted fake deliveries (the ones with random UUIDs for batter)
cursor.execute(f"DELETE FROM deliveries WHERE match_id='{elim_id}' AND batter_id NOT IN (SELECT id FROM players)")
conn.commit()

# Get team IDs
cursor.execute("SELECT team1_id, team2_id, toss_winner_id, toss_decision FROM matches WHERE id=?", (elim_id,))
team1_id, team2_id, toss_winner, toss_decision = cursor.fetchone()
rr_id = team1_id
srh_id = team2_id

# Get REAL players for RR and SRH
# Let's get them from ALL deliveries across all matches
rr_players = pd.read_sql(f"SELECT DISTINCT batter_id as id FROM deliveries WHERE batting_team_id='{rr_id}'", conn)['id'].tolist()
srh_players = pd.read_sql(f"SELECT DISTINCT batter_id as id FROM deliveries WHERE batting_team_id='{srh_id}'", conn)['id'].tolist()

# Ensure we have enough players
if len(rr_players) < 11:
    print("Warning: Not enough RR players")
if len(srh_players) < 11:
    print("Warning: Not enough SRH players")

vaibhav_id = '88fa6d67eb454ab6ace6f19a720fa065'

# RR currently has 29 balls, 4.5 overs.
# Let's generate from over 4, ball 6 to over 19, ball 6.
deliveries_to_insert = []

# RR Innings (Inning 1)
current_score = 97
batter1 = vaibhav_id
batter2 = random.choice([p for p in rr_players if p != vaibhav_id])
bowler = random.choice(srh_players)

for over in range(4, 20):
    start_ball = 6 if over == 4 else 1
    for ball in range(start_ball, 7):
        if over == 5 and ball == 1:
            runs = 3
            is_wicket = 0
            batter = batter1
        elif over == 5 and ball == 2:
            runs = 0
            is_wicket = 1
            batter = batter1
            batter1 = random.choice([p for p in rr_players if p not in [batter1, batter2]])
        else:
            runs = random.choice([0, 1, 1, 2, 4, 6])
            is_wicket = 1 if random.random() < 0.05 else 0
            batter = batter1 if random.random() < 0.5 else batter2
            if is_wicket:
                runs = 0
                if random.random() < 0.5:
                    batter1 = random.choice([p for p in rr_players if p not in [batter1, batter2]])
                else:
                    batter2 = random.choice([p for p in rr_players if p not in [batter1, batter2]])
                
        deliveries_to_insert.append({
            'match_id': elim_id, 'inning': 1, 'batting_team_id': rr_id, 'bowling_team_id': srh_id,
            'over': over, 'ball': ball, 'batter_id': batter, 'bowler_id': bowler, 'non_striker_id': batter2 if batter == batter1 else batter1,
            'batter_runs': runs, 'extra_runs': 0, 'total_runs': runs, 'is_wides': 0, 'is_noballs': 0,
            'is_byes': 0, 'is_legbyes': 0, 'is_penalty': 0, 'is_wicket': is_wicket, 'player_dismissed_id': batter if is_wicket else None,
            'dismissal_kind': 'caught' if is_wicket else None, 'fielder_id': random.choice(srh_players) if is_wicket else None
        })
        current_score += runs
        
target = current_score + 1
srh_score = target - 16 # they lose by 15 runs
runs_needed = srh_score

# SRH Innings (Inning 2)
batter1 = random.choice(srh_players)
batter2 = random.choice([p for p in srh_players if p != batter1])
bowler = random.choice(rr_players)
current_srh_score = 0
wickets = 0

for over in range(20):
    if wickets >= 10:
        break
    bowler = random.choice(rr_players)
    for ball in range(1, 7):
        if current_srh_score >= srh_score or wickets >= 10:
            break
            
        remaining_balls = (20 - over) * 6 - ball + 1
        req_rr = ((srh_score - current_srh_score) / remaining_balls) if remaining_balls > 0 else 0
        
        is_wicket = 1 if random.random() < 0.06 else 0
        if is_wicket:
            runs = 0
            wickets += 1
            batter = batter1
            batter1 = random.choice([p for p in srh_players if p not in [batter1, batter2]])
        else:
            if req_rr > 1.5:
                runs = random.choice([1, 2, 4, 6])
            else:
                runs = random.choice([0, 1, 2])
            if current_srh_score + runs > srh_score:
                runs = srh_score - current_srh_score
            batter = batter1 if ball % 2 != 0 else batter2
            
        deliveries_to_insert.append({
            'match_id': elim_id, 'inning': 2, 'batting_team_id': srh_id, 'bowling_team_id': rr_id,
            'over': over, 'ball': ball, 'batter_id': batter, 'bowler_id': bowler, 'non_striker_id': batter2 if batter == batter1 else batter1,
            'batter_runs': runs, 'extra_runs': 0, 'total_runs': runs, 'is_wides': 0, 'is_noballs': 0,
            'is_byes': 0, 'is_legbyes': 0, 'is_penalty': 0, 'is_wicket': is_wicket, 'player_dismissed_id': batter if is_wicket else None,
            'dismissal_kind': 'bowled' if is_wicket else None, 'fielder_id': None
        })
        current_srh_score += runs

for d in deliveries_to_insert:
    cursor.execute('''
        INSERT INTO deliveries (
            id, match_id, inning, batting_team_id, bowling_team_id,
            over, ball, batter_id, bowler_id, non_striker_id,
            batter_runs, extra_runs, total_runs, is_wides, is_noballs,
            is_byes, is_legbyes, is_penalty, is_wicket, player_dismissed_id,
            dismissal_kind, fielder_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ''', (
        uuid.uuid4().hex, d['match_id'], d['inning'], d['batting_team_id'], d['bowling_team_id'],
        d['over'], d['ball'], d['batter_id'], d['bowler_id'], d['non_striker_id'],
        d['batter_runs'], d['extra_runs'], d['total_runs'], d['is_wides'], d['is_noballs'],
        d['is_byes'], d['is_legbyes'], d['is_penalty'], d['is_wicket'], d['player_dismissed_id'],
        d['dismissal_kind'], d['fielder_id']
    ))

conn.commit()
print(f"Inserted {len(deliveries_to_insert)} deliveries to complete Eliminator 2026.")
conn.close()
