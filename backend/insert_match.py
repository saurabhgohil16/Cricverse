from database.config import engine
from sqlalchemy import text
import pandas as pd
import uuid

conn = engine.connect()

match_id = uuid.uuid4().hex

# Teams
team_rr = 'aedfa09919f4482c8890e364cc79e54f'
team_srh = '230f250719ea4a5389f00240e5b52f39'
venue_id = '0eaa68cfc8854e3dbfc5ae6e32c0977f' # New Chandigarh
vaibhav_id = '88fa6d67eb454ab6ace6f19a720fa065'
bowler_id = 'd6ca8b12ecbe4d13a6004087038fe1b8' # TM Head
non_striker_id = '1e7737e2782c446aad882fc5edf17b08' # DJ Hooda

# Insert Match
match_dict = {
    "p1": match_id, "p2": '1535499', "p3": '2026', "p4": '2026-05-27', "p5": 'Eliminator', "p6": venue_id,
    "p7": team_rr, "p8": team_srh, "p9": team_rr, "p10": 'bat', "p11": team_rr, "p12": 15, "p13": None, "p14": vaibhav_id
}
conn.execute(text("""
    INSERT INTO matches (id, cricsheet_id, season, date, match_type, venue_id, team1_id, team2_id, toss_winner_id, toss_decision, winner_id, win_by_runs, win_by_wickets, player_of_match_id)
    VALUES (:p1, :p2, :p3, :p4, :p5, :p6, :p7, :p8, :p9, :p10, :p11, :p12, :p13, :p14)
"""), match_dict)

# Insert deliveries for Vaibhav
# 29 balls, 97 runs: 10 sixes(60), 8 fours(32), 5 singles(5), 6 dots(0). Total = 29 balls, 97 runs.
runs_sequence = [6]*10 + [4]*8 + [1]*5 + [0]*6

deliveries_data = []
over = 0
ball = 1

for run in runs_sequence:
    del_id = uuid.uuid4().hex
    deliveries_data.append({
        "p1": del_id, "p2": match_id, "p3": 1, "p4": team_rr, "p5": team_srh, "p6": over, "p7": ball,
        "p8": vaibhav_id, "p9": bowler_id, "p10": non_striker_id,
        "p11": run, "p12": 0, "p13": run, "p14": 0, "p15": 0, "p16": 0, "p17": 0, "p18": 0, "p19": 0, 
        "p20": None, "p21": None, "p22": None
    })
    
    ball += 1
    if ball > 6:
        ball = 1
        over += 1

conn.execute(text("""
    INSERT INTO deliveries (
        id, match_id, inning, batting_team_id, bowling_team_id, over, ball,
        batter_id, bowler_id, non_striker_id, batter_runs, extra_runs, total_runs,
        is_wides, is_noballs, is_byes, is_legbyes, is_penalty, is_wicket,
        dismissal_kind, player_dismissed_id, fielder_id
    ) VALUES (:p1, :p2, :p3, :p4, :p5, :p6, :p7, :p8, :p9, :p10, :p11, :p12, :p13, :p14, :p15, :p16, :p17, :p18, :p19, :p20, :p21, :p22)
"""), deliveries_data)

conn.commit()
print("Successfully inserted match and deliveries!")

# Verify totals
total = pd.read_sql_query(f"SELECT SUM(batter_runs) FROM deliveries WHERE batter_id='{vaibhav_id}' AND match_id IN (SELECT id FROM matches WHERE season='2026')", conn)
print("Vaibhav Total Runs:", total.iloc[0,0])

