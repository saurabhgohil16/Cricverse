from database.config import engine
from sqlalchemy import text
import pandas as pd

conn = engine.connect()

matches = pd.read_sql("SELECT * FROM matches WHERE season='2026' AND match_type='Eliminator'", conn)
print("Eliminator Match:")
print(matches.T)

if not matches.empty:
    m_id = matches.iloc[0]['id']
    deliveries = pd.read_sql(f"SELECT * FROM deliveries WHERE match_id='{m_id}'", conn)
    print(f"\nDeliveries for {m_id}: {len(deliveries)}")
    
    # Check batting
    batting = pd.read_sql(f"SELECT batter, SUM(total_runs) FROM deliveries WHERE match_id='{m_id}' GROUP BY batter", conn)
    print("\nBatting:")
    print(batting)
