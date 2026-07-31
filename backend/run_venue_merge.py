from database.config import engine
from sqlalchemy import text
import time

VENUE_MAPPING = {
    'M Chinnaswamy Stadium, Bengaluru': [
        'M Chinnaswamy Stadium',
        'M.Chinnaswamy Stadium',
        'M Chinnaswamy Stadium, Bengaluru'
    ],
    'Arun Jaitley Stadium, Delhi': [
        'Feroz Shah Kotla',
        'Arun Jaitley Stadium',
        'Arun Jaitley Stadium, Delhi'
    ],
    'Eden Gardens, Kolkata': [
        'Eden Gardens',
        'Eden Gardens, Kolkata'
    ],
    'Wankhede Stadium, Mumbai': [
        'Wankhede Stadium',
        'Wankhede Stadium, Mumbai'
    ],
    'MA Chidambaram Stadium, Chennai': [
        'MA Chidambaram Stadium, Chepauk',
        'MA Chidambaram Stadium',
        'MA Chidambaram Stadium, Chepauk, Chennai',
        'MA Chidambaram Stadium, Chennai'
    ],
    'Rajiv Gandhi International Stadium, Hyderabad': [
        'Rajiv Gandhi International Stadium, Uppal',
        'Rajiv Gandhi International Stadium',
        'Rajiv Gandhi International Stadium, Uppal, Hyderabad',
        'Rajiv Gandhi International Stadium, Hyderabad'
    ],
    'Punjab Cricket Association IS Bindra Stadium, Mohali': [
        'Punjab Cricket Association Stadium, Mohali',
        'Punjab Cricket Association IS Bindra Stadium, Mohali',
        'Punjab Cricket Association IS Bindra Stadium',
        'Punjab Cricket Association IS Bindra Stadium, Mohali, Chandigarh'
    ],
    'Maharashtra Cricket Association Stadium, Pune': [
        'Subrata Roy Sahara Stadium',
        'Maharashtra Cricket Association Stadium',
        'Maharashtra Cricket Association Stadium, Pune'
    ],
    'Saurashtra Cricket Association Stadium': [
        'Saurashtra Cricket Association Stadium'
    ],
    'Brabourne Stadium, Mumbai': [
        'Brabourne Stadium',
        'Brabourne Stadium, Mumbai'
    ],
    'Narendra Modi Stadium, Ahmedabad': [
        'Sardar Patel Stadium, Motera',
        'Narendra Modi Stadium, Ahmedabad'
    ],
    'Sawai Mansingh Stadium, Jaipur': [
        'Sawai Mansingh Stadium',
        'Sawai Mansingh Stadium, Jaipur'
    ],
    'Dr DY Patil Sports Academy, Mumbai': [
        'Dr DY Patil Sports Academy',
        'Dr DY Patil Sports Academy, Mumbai'
    ],
    'Bharat Ratna Shri Atal Bihari Vajpayee Ekana Cricket Stadium, Lucknow': [
        'Bharat Ratna Shri Atal Bihari Vajpayee Ekana Cricket Stadium, Lucknow'
    ],
    'Himachal Pradesh Cricket Association Stadium, Dharamsala': [
        'Himachal Pradesh Cricket Association Stadium',
        'Himachal Pradesh Cricket Association Stadium, Dharamsala'
    ],
    'Zayed Cricket Stadium, Abu Dhabi': [
        'Sheikh Zayed Stadium',
        'Zayed Cricket Stadium, Abu Dhabi'
    ]
}

db_path = 'data/processed/ipl.db'
import sys
import os
from sqlalchemy import text

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from database.config import engine

print('Starting venue merge...')
with engine.begin() as conn:
    for unified_name, aliases in VENUE_MAPPING.items():
        print(f'Checking {unified_name}')
        # In SQLAlchemy, we can use the `IN :aliases` syntax passing a list directly
        # but sometimes it requires explicit bindparam or tuple. Using IN :aliases usually works in modern SQLAlchemy.
        rows = conn.execute(
            text('SELECT id, name FROM venues WHERE name IN :aliases'),
            {"aliases": tuple(aliases)}
        ).fetchall()
        
        if not rows: continue
        
        unified_id = None
        for r_id, r_name in rows:
            if r_name == unified_name:
                unified_id = r_id
                break
                
        if not unified_id:
            unified_id = rows[0][0]
            conn.execute(
                text('UPDATE venues SET name = :unified_name WHERE id = :unified_id'),
                {"unified_name": unified_name, "unified_id": unified_id}
            )
            
        ids_to_merge = [r_id for r_id, r_name in rows if r_id != unified_id]
        if ids_to_merge:
            for old_id in ids_to_merge:
                conn.execute(
                    text('UPDATE matches SET venue_id = :unified_id WHERE venue_id = :old_id'),
                    {"unified_id": unified_id, "old_id": old_id}
                )
            
            conn.execute(
                text('DELETE FROM venues WHERE id IN :ids_to_merge'),
                {"ids_to_merge": tuple(ids_to_merge)}
            )
            print(f'Merged {len(ids_to_merge)} aliases into {unified_name}')

print('Venue merge complete.')
