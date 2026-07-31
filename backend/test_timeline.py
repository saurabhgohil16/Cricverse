from database.config import engine
from sqlalchemy import text
import pandas as pd

conn = engine.connect()
df = pd.read_sql("SELECT match_id, inning, over, SUM(total_runs) as runs, SUM(is_wicket) as wickets FROM deliveries WHERE match_id='9182ed95bc1d4f45920681ff32953688' GROUP BY inning, over", conn)
print(df.head())
print(len(df))
