import sys

content = open('backend/api/players.py', 'r').read()

search = '''        result = db.execute(raw_sql, {"team_id": team_id.replace('-', '')})
        player_ids = [row[0] for row in result]
        query = query.filter(Player.id.in_(player_ids))'''

replace = '''        result = db.execute(raw_sql, {"team_id": team_id.replace('-', '')})
        player_ids = [row[0] for row in result]
        
        if not player_ids:
            query = query.filter(Player.id == None)
        else:
            import uuid
            uuid_list = [uuid.UUID(p) for p in player_ids]
            query = query.filter(Player.id.in_(uuid_list))'''

if search in content:
    content = content.replace(search, replace)
    with open('backend/api/players.py', 'w') as f:
        f.write(content)
    print('Updated successfully!')
else:
    print('Search block not found!')
