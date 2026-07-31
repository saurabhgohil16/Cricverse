import os
import sys
import pandas as pd
from dotenv import load_dotenv
load_dotenv()  # Load before importing database.config

from sqlalchemy import create_engine, text
from sqlalchemy.dialects.postgresql import insert as pg_insert
from database.config import engine as pg_engine
from models.schema import (
    Base, Team, Venue, Player, Match, Delivery, ProcessedFile, 
    SeasonStats, BattingStats, BowlingStats, FieldingStats, 
    PowerplayStats, DeathOverStats, User, LoginHistory
)

# SQLite engine
sqlite_engine = create_engine('sqlite:///data/processed/ipl.db')

# Proper ordering to preserve foreign keys
tables_to_migrate = [
    ('users', User),
    ('processed_files', ProcessedFile),
    ('teams', Team),
    ('venues', Venue),
    ('players', Player),
    ('matches', Match),
    ('login_history', LoginHistory),
    ('deliveries', Delivery),
    ('season_stats', SeasonStats),
    ('batting_stats', BattingStats),
    ('bowling_stats', BowlingStats),
    ('fielding_stats', FieldingStats),
    ('powerplay_stats', PowerplayStats),
    ('death_over_stats', DeathOverStats)
]

def migrate():
    print("Starting migration...")
    
    # Add missing column if necessary
    try:
        with pg_engine.begin() as conn:
            conn.execute(text("ALTER TABLE matches ADD COLUMN IF NOT EXISTS dls_applied BOOLEAN DEFAULT FALSE;"))
            print("Ensured dls_applied exists in matches table.")
    except Exception as e:
        print(f"Warning: Could not alter matches table: {e}")

    # Ensure tables exist in PostgreSQL
    Base.metadata.create_all(pg_engine)

    stats = {}

    for table_name, model in tables_to_migrate:
        print(f"Reading {table_name} from SQLite...")
        try:
            df = pd.read_sql_table(table_name, sqlite_engine)
        except ValueError:
            print(f"Table {table_name} not found in SQLite. Skipping.\n")
            continue
            
        sqlite_count = len(df)
        print(f"Found {sqlite_count} rows in SQLite for {table_name}.")
        
        if sqlite_count > 0:
            import uuid
            from sqlalchemy.types import Uuid
            
            records = df.to_dict(orient='records')
            valid_columns = set(c.name for c in model.__table__.columns)
            uuid_cols = set(c.name for c in model.__table__.columns if isinstance(c.type, Uuid))
            from sqlalchemy.types import Boolean
            bool_cols = set(c.name for c in model.__table__.columns if isinstance(c.type, Boolean))
            
            # Sanitize records
            for r in records:
                for k in list(r.keys()):
                    if k not in valid_columns:
                        del r[k]
                    elif pd.isna(r[k]):
                        r[k] = None
                    elif k in bool_cols and r[k] is not None:
                        r[k] = bool(r[k])
                    elif k in uuid_cols and r[k] is not None:
                        if isinstance(r[k], str):
                            val = r[k].strip()
                            if not val or val.lower() in ('none', 'null'):
                                r[k] = None
                            else:
                                r[k] = uuid.UUID(val)
                    elif isinstance(r[k], pd.Timestamp):
                        r[k] = r[k].to_pydatetime()
            
            chunk_size = 2000
            print(f"Inserting into PostgreSQL in chunks of {chunk_size}...")
            
            try:
                with pg_engine.begin() as conn:
                    for i in range(0, len(records), chunk_size):
                        chunk = records[i:i + chunk_size]
                        stmt = pg_insert(model.__table__).values(chunk)
                        # Skip duplicates based on primary key constraint
                        stmt = stmt.on_conflict_do_nothing()
                        conn.execute(stmt)
            except Exception as e:
                import traceback
                print(f"\nERROR migrating table '{table_name}': {e}")
                if hasattr(e, 'orig'):
                    print(f"ORIGINAL ERROR: {e.orig}")
                traceback.print_exc()
                sys.exit(1)
        
        # Verify pg count
        with pg_engine.connect() as conn:
            pg_count = conn.execute(text(f"SELECT COUNT(*) FROM {table_name}")).scalar()
            
        stats[table_name] = {'sqlite': sqlite_count, 'pg': pg_count}
        print(f"Finished {table_name}. PG rows: {pg_count}\n")

    print("========================================")
    print("MIGRATION COMPLETE")
    print("========================================")
    for table_name, model in tables_to_migrate:
        if table_name in stats:
            s_count = stats[table_name]['sqlite']
            p_count = stats[table_name]['pg']
            match_str = 'YES' if s_count == p_count else 'NO'
            print(f"{table_name.capitalize()}:")
            print(f"  SQLite rows: {s_count}")
            print(f"  PostgreSQL rows: {p_count}")
            print(f"  Match: {match_str}\n")

if __name__ == "__main__":
    migrate()
