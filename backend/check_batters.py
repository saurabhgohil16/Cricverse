from database.config import engine
from sqlalchemy import text
import pandas as pd
pd.set_option('display.max_columns', None)
pd.set_option('display.width', 1000)

conn = engine.connect()
q = """
SELECT batter_id, (SELECT name FROM players WHERE id=batter_id) as name, SUM(total_runs), COUNT(id) 
FROM deliveries 
WHERE match_id='25b4a1a5bf2f4f1e813625b26f2af17b' 
GROUP BY batter_id
"""
print(pd.read_sql(q, conn))
