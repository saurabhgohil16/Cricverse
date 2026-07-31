from database.config import engine
from sqlalchemy import text

conn = engine.connect()
cursor = conn.cursor()

# Qualifier 2
cursor.execute("SELECT SUM(batter_runs), COUNT(id) FROM deliveries WHERE match_id='25b4a1a5bf2f4f1e813625b26f2af17b' AND batter_id='88fa6d67eb454ab6ace6f19a720fa065' AND is_wides=0")
print("Qualifier 2 runs, balls:", cursor.fetchone())

# Eliminator
cursor.execute("SELECT id FROM matches WHERE season='2026' AND match_type='Eliminator'")
elim_id = cursor.fetchone()[0]
cursor.execute(f"SELECT SUM(batter_runs), COUNT(id) FROM deliveries WHERE match_id='{elim_id}' AND batter_id='88fa6d67eb454ab6ace6f19a720fa065' AND is_wides=0")
print("Eliminator runs, balls:", cursor.fetchone())
