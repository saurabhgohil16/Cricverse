import sqlite3
import pandas as pd
pd.set_option('display.max_columns', None)
pd.set_option('display.width', 1000)

conn = sqlite3.connect('data/processed/ipl.db')
q = """
SELECT batter_id, (SELECT name FROM players WHERE id=batter_id) as name, SUM(total_runs), COUNT(id) 
FROM deliveries 
WHERE match_id='25b4a1a5bf2f4f1e813625b26f2af17b' 
GROUP BY batter_id
"""
print(pd.read_sql(q, conn))
