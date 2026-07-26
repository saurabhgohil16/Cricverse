import sys

content = open('backend/api/players.py', 'r').read()

search = '''@router.get("", response_model=PaginatedResponse[PlayerResponse])
def get_players(
    name: Optional[str] = None,
    sort_by: str = Query("name", description="Field to sort by"),
    sort_order: str = Query("asc", description="Sort order (asc or desc)"),
    params: PaginationParams = Depends(),
    db: Session = Depends(get_db)
):
    query = db.query(Player)
    if name:
        query = query.filter(Player.name.ilike(f"%{name}%"))'''

replace = '''@router.get("", response_model=PaginatedResponse[PlayerResponse])
def get_players(
    name: Optional[str] = None,
    team_id: Optional[str] = None,
    sort_by: str = Query("name", description="Field to sort by"),
    sort_order: str = Query("asc", description="Sort order (asc or desc)"),
    params: PaginationParams = Depends(),
    db: Session = Depends(get_db)
):
    from sqlalchemy import text
    query = db.query(Player)
    
    if team_id and team_id != 'All':
        raw_sql = text("""
            WITH LastMatches AS (
                SELECT batter_id as player_id, batting_team_id as team_id, m.date as match_date
                FROM deliveries d
                JOIN matches m ON d.match_id = m.id
                UNION
                SELECT bowler_id as player_id, bowling_team_id as team_id, m.date as match_date
                FROM deliveries d
                JOIN matches m ON d.match_id = m.id
            ),
            RankedTeams AS (
                SELECT player_id, team_id, match_date,
                       ROW_NUMBER() OVER(PARTITION BY player_id ORDER BY match_date DESC) as rn
                FROM LastMatches
            )
            SELECT player_id
            FROM RankedTeams
            WHERE rn = 1 AND team_id = :team_id
        """)
        
        result = db.execute(raw_sql, {"team_id": team_id.replace('-', '')})
        player_ids = [row[0] for row in result]
        query = query.filter(Player.id.in_(player_ids))

    if name:
        query = query.filter(Player.name.ilike(f"%{name}%"))'''

if search in content:
    content = content.replace(search, replace)
    with open('backend/api/players.py', 'w') as f:
        f.write(content)
    print('Updated successfully!')
else:
    print('Search block not found!')
