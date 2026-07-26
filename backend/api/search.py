from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_

from database.config import get_db
from models.schema import Team, Player, Venue
from schemas.api_schemas import SearchResponse, SearchResultItem

router = APIRouter(prefix="/api/search", tags=["Search"])

@router.get("", response_model=SearchResponse)
def global_search(
    q: str = Query(..., min_length=2, description="Search query"),
    db: Session = Depends(get_db)
):
    results = []
    
    # Search Teams
    teams = db.query(Team).filter(Team.name.ilike(f"%{q}%")).limit(5).all()
    for team in teams:
        results.append(SearchResultItem(id=team.id, name=team.name, type="team"))
        
    # Search Players
    players = db.query(Player).filter(Player.name.ilike(f"%{q}%")).limit(10).all()
    if players:
        import uuid
        from sqlalchemy import text
        player_ids_str = ", ".join([f"'{p.id.hex}'" for p in players])
        
        raw_sql = text(f"""
            WITH LastMatches AS (
                SELECT batter_id as player_id, batting_team_id as team_id, m.date as match_date
                FROM deliveries d
                JOIN matches m ON d.match_id = m.id
                WHERE d.batter_id IN ({player_ids_str})
                UNION
                SELECT bowler_id as player_id, bowling_team_id as team_id, m.date as match_date
                FROM deliveries d
                JOIN matches m ON d.match_id = m.id
                WHERE d.bowler_id IN ({player_ids_str})
            ),
            RankedTeams AS (
                SELECT player_id, team_id, match_date,
                       ROW_NUMBER() OVER(PARTITION BY player_id ORDER BY match_date DESC) as rn
                FROM LastMatches
            )
            SELECT r.player_id, t.name as team_name
            FROM RankedTeams r
            JOIN teams t ON r.team_id = t.id
            WHERE r.rn = 1
        """)
        
        result = db.execute(raw_sql)
        team_map = {uuid.UUID(row[0]): row[1] for row in result}
        
        for player in players:
            team_name = team_map.get(player.id, "Unknown Team")
            results.append(SearchResultItem(id=player.id, name=player.name, type="player", detail=team_name))
        
    # Search Venues
    venues = db.query(Venue).filter(or_(Venue.name.ilike(f"%{q}%"), Venue.city.ilike(f"%{q}%"))).limit(5).all()
    for venue in venues:
        results.append(SearchResultItem(id=venue.id, name=venue.name, type="venue", detail=venue.city))
        
    return SearchResponse(results=results)
