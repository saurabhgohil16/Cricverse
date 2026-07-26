import sqlite3
import pandas as pd
import uuid

conn = sqlite3.connect('data/processed/ipl.db')
cursor = conn.cursor()

match_id = uuid.uuid4().hex

# Teams
team_rr = 'aedfa09919f4482c8890e364cc79e54f'
team_srh = '230f250719ea4a5389f00240e5b52f39'
venue_id = '0eaa68cfc8854e3dbfc5ae6e32c0977f' # New Chandigarh
vaibhav_id = '88fa6d67eb454ab6ace6f19a720fa065'
bowler_id = 'd6ca8b12ecbe4d13a6004087038fe1b8' # TM Head
non_striker_id = '1e7737e2782c446aad882fc5edf17b08' # DJ Hooda

# Insert Match
match_data = (
    match_id, '1535499', '2026', '2026-05-27', 'Eliminator', venue_id,
    team_rr, team_srh, team_rr, 'bat', team_rr, 15, None, vaibhav_id
)
cursor.execute("""
    INSERT INTO matches (id, cricsheet_id, season, date, match_type, venue_id, team1_id, team2_id, toss_winner_id, toss_decision, winner_id, win_by_runs, win_by_wickets, player_of_match_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
""", match_data)

# Insert deliveries for Vaibhav
# 29 balls, 97 runs: 10 sixes(60), 8 fours(32), 5 singles(5), 6 dots(0). Total = 29 balls, 97 runs.
runs_sequence = [6]*10 + [4]*8 + [1]*5 + [0]*6

deliveries_data = []
over = 0
ball = 1

for run in runs_sequence:
    del_id = uuid.uuid4().hex
    deliveries_data.append((
        del_id, match_id, 1, team_rr, team_srh, over, ball,
        vaibhav_id, bowler_id, non_striker_id,
        run, 0, run, 0, 0, 0, 0, 0, 0, None, None, None
    ))
    
    ball += 1
    if ball > 6:
        ball = 1
        over += 1

cursor.executemany("""
    INSERT INTO deliveries (
        id, match_id, inning, batting_team_id, bowling_team_id, over, ball,
        batter_id, bowler_id, non_striker_id, batter_runs, extra_runs, total_runs,
        is_wides, is_noballs, is_byes, is_legbyes, is_penalty, is_wicket,
        dismissal_kind, player_dismissed_id, fielder_id
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
""", deliveries_data)

conn.commit()
print("Successfully inserted match and deliveries!")

# Verify totals
total = pd.read_sql_query(f"SELECT SUM(batter_runs) FROM deliveries WHERE batter_id='{vaibhav_id}' AND match_id IN (SELECT id FROM matches WHERE season='2026')", conn)
print("Vaibhav Total Runs:", total.iloc[0,0])

