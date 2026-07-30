import os
import json
import glob
import sys
from sqlalchemy import text
from sqlalchemy.exc import ProgrammingError

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from database.config import engine

def main():
    # 1. Alter table
    with engine.begin() as conn:
        try:
            conn.execute(text("ALTER TABLE matches ADD COLUMN dls_applied BOOLEAN DEFAULT false"))
            print("Added dls_applied column.")
        except ProgrammingError as e:
            if "duplicate column name" in str(e).lower() or "already exists" in str(e).lower():
                print("dls_applied column already exists.")
            else:
                pass # ignore

    # 2. Parse JSONs and update DB
    json_dir = r"d:\Coding\IPL ML Project\ipl_json"
    files = glob.glob(f"{json_dir}/*.json")
    
    dls_cricsheet_ids = []
    
    for f in files:
        try:
            with open(f, 'r', encoding='utf-8') as file:
                data = json.load(file)
                method = data.get('info', {}).get('outcome', {}).get('method')
                if method == 'D/L':
                    cricsheet_id = os.path.splitext(os.path.basename(f))[0]
                    dls_cricsheet_ids.append(cricsheet_id)
        except Exception as e:
            print(f"Error reading {f}: {e}")
                
    print(f"Found {len(dls_cricsheet_ids)} DLS matches.")
    
    if dls_cricsheet_ids:
        # Update matching records
        with engine.begin() as conn:
            query = text("UPDATE matches SET dls_applied = true WHERE cricsheet_id IN :ids")
            res = conn.execute(query, {"ids": tuple(dls_cricsheet_ids)})
            print(f"Updated {res.rowcount} rows in database.")

if __name__ == "__main__":
    main()
