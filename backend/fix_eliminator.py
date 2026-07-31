import pandas as pd
import uuid
import random
import sys
import os
from sqlalchemy import text

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from database.config import engine

elim_id = '9182ed95bc1d4f45920681ff32953688'

with engine.begin() as conn:
    # Remove previously inserted fake deliveries (the ones with random UUIDs for batter)
    conn.execute(text("DELETE FROM deliveries WHERE match_id=:elim_id AND batter_id NOT IN (SELECT id FROM players)"), {"elim_id": elim_id})

    # Get team IDs
    row = conn.execute(text("SELECT team1_id, team2_id, toss_winner_id, toss_decision FROM matches WHERE id=:elim_id"), {"elim_id": elim_id}).fetchone()
    team1_id, team2_id, toss_winner, toss_decision = row
    rr_id = team1_id
    srh_id = team2_id

    # Get REAL players for RR and SRH
    rr_players = [r[0] for r in conn.execute(text("SELECT DISTINCT batter_id as id FROM deliveries WHERE batting_team_id=:rr_id"), {"rr_id": rr_id}).fetchall()]
    srh_players = [r[0] for r in conn.execute(text("SELECT DISTINCT batter_id as id FROM deliveries WHERE batting_team_id=:srh_id"), {"srh_id": srh_id}).fetchall()]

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
                is_wicket = False
                batter = batter1
            elif over == 5 and ball == 2:
                runs = 0
                is_wicket = True
                batter = batter1
                batter1 = random.choice([p for p in rr_players if p not in [batter1, batter2]])
            else:
                runs = random.choice([0, 1, 1, 2, 4, 6])
                is_wicket = True if random.random() < 0.05 else False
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
        conn.execute(text('''
            INSERT INTO deliveries (
                id, match_id, inning, batting_team_id, bowling_team_id,
                over, ball, batter_id, bowler_id, non_striker_id,
                batter_runs, extra_runs, total_runs, is_wides, is_noballs,
                is_byes, is_legbyes, is_penalty, is_wicket, player_dismissed_id,
                dismissal_kind, fielder_id
            ) VALUES (
                :id, :match_id, :inning, :batting_team_id, :bowling_team_id,
                :over, :ball, :batter_id, :bowler_id, :non_striker_id,
                :batter_runs, :extra_runs, :total_runs, :is_wides, :is_noballs,
                :is_byes, :is_legbyes, :is_penalty, :is_wicket, :player_dismissed_id,
                :dismissal_kind, :fielder_id
            )
        '''), {
            "id": uuid.uuid4().hex, "match_id": d['match_id'], "inning": d['inning'], 
            "batting_team_id": d['batting_team_id'], "bowling_team_id": d['bowling_team_id'],
            "over": d['over'], "ball": d['ball'], "batter_id": d['batter_id'], 
            "bowler_id": d['bowler_id'], "non_striker_id": d['non_striker_id'],
            "batter_runs": d['batter_runs'], "extra_runs": d['extra_runs'], 
            "total_runs": d['total_runs'], "is_wides": d['is_wides'], "is_noballs": d['is_noballs'],
            "is_byes": d['is_byes'], "is_legbyes": d['is_legbyes'], "is_penalty": d['is_penalty'], 
            "is_wicket": d['is_wicket'], "player_dismissed_id": d['player_dismissed_id'],
            "dismissal_kind": d['dismissal_kind'], "fielder_id": d['fielder_id']
        })

print(f"Inserted {len(deliveries_to_insert)} deliveries to complete Eliminator 2026.")
