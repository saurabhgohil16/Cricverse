import sqlite3
import pandas as pd

conn = sqlite3.connect('backend/ipl.db')

sql = """
WITH Batting AS (
    SELECT batter_id as player_id, SUM(batter_runs) as runs, COUNT(match_id) as balls_faced
    FROM deliveries GROUP BY batter_id
),
Bowling AS (
    SELECT bowler_id as player_id, 
           SUM(CASE WHEN is_wicket=1 AND dismissal_kind NOT IN ('run out', 'retired hurt', 'obstructing the field') THEN 1 ELSE 0 END) as wickets,
           COUNT(match_id) as balls_bowled
    FROM deliveries GROUP BY bowler_id
),
PlayerStats AS (
    SELECT p.id, p.name, p.registry_id, 
           COALESCE(b1.runs, 0) as runs, 
           COALESCE(b2.wickets, 0) as wickets, 
           COALESCE(b1.balls_faced, 0) as balls_faced, 
           COALESCE(b2.balls_bowled, 0) as balls_bowled,
           CASE 
             WHEN COALESCE(b2.wickets, 0) > 5 AND COALESCE(b2.balls_bowled, 0) > 120 AND COALESCE(b1.runs, 0) > 200 THEN 'All-Rounder'
             WHEN COALESCE(b2.balls_bowled, 0) > 120 OR COALESCE(b2.wickets, 0) >= 10 THEN 'Bowler'
             ELSE 'Batsman'
           END as role
    FROM players p
    LEFT JOIN Batting b1 ON p.id = b1.player_id
    LEFT JOIN Bowling b2 ON p.id = b2.player_id
)
SELECT id, name, registry_id, runs, wickets, role
FROM PlayerStats
ORDER BY runs DESC
LIMIT 10
"""

df = pd.read_sql(sql, conn)
print(df)
