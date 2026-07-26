import os
import sqlite3
import json
import glob

def main():
    # 1. Alter table
    db_path = r"d:\Coding\IPL ML Project\ipl-analysis\backend\data\processed\ipl.db"
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    try:
        cursor.execute("ALTER TABLE matches ADD COLUMN dls_applied BOOLEAN DEFAULT 0")
        print("Added dls_applied column.")
    except sqlite3.OperationalError as e:
        if "duplicate column name" in str(e).lower():
            print("dls_applied column already exists.")
        else:
            raise e
            
    conn.commit()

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
        placeholders = ','.join(['?'] * len(dls_cricsheet_ids))
        query = f"UPDATE matches SET dls_applied = 1 WHERE cricsheet_id IN ({placeholders})"
        cursor.execute(query, dls_cricsheet_ids)
        conn.commit()
        print(f"Updated {cursor.rowcount} rows in database.")
        
    conn.close()

if __name__ == "__main__":
    main()
