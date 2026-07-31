from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from database.config import get_db
from models.schema import Match, Team, Player, Venue
from schemas.api_schemas import DashboardResponse
from cachetools import TTLCache, cached

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])

dashboard_cache = TTLCache(maxsize=1, ttl=3600)

@cached(dashboard_cache)
def _get_dashboard_stats(db: Session, season: str = None):
    match_query = db.query(func.count(Match.id))
    
    # If a season is provided, filter matches by season
    if season and season.lower() not in ['all', 'none', 'null']:
        match_query = match_query.filter(Match.season == season)
        # For teams, players, venues, we should ideally join with Match to filter by season,
        # but for simplicity we can just return the global counts for Teams/Players/Venues, 
        # or we can count distinct teams in that season.
        total_matches = match_query.scalar() or 0
        
        # Count distinct teams in the season
        team1 = db.query(Match.team1_id).filter(Match.season == season)
        team2 = db.query(Match.team2_id).filter(Match.season == season)
        total_teams = db.query(Team.id).filter(Team.id.in_(team1.union(team2))).count()
        
        # Distinct Venues
        total_venues = db.query(Match.venue_id).filter(Match.season == season).distinct().count()
        
        # Count distinct players who participated in the season
        from sqlalchemy import text
        total_players_sql = text("""
            SELECT COUNT(DISTINCT player_id) 
            FROM (
                SELECT d.batter_id as player_id FROM deliveries d JOIN matches m ON d.match_id = m.id WHERE m.season = :season
                UNION
                SELECT d.non_striker_id as player_id FROM deliveries d JOIN matches m ON d.match_id = m.id WHERE m.season = :season
                UNION
                SELECT d.bowler_id as player_id FROM deliveries d JOIN matches m ON d.match_id = m.id WHERE m.season = :season
            ) as all_players
        """)
        total_players = db.execute(total_players_sql, {"season": season}).scalar() or 0
    else:
        total_matches = match_query.scalar() or 0
        total_teams = db.query(func.count(Team.id)).scalar() or 0
        total_players = db.query(func.count(Player.id)).scalar() or 0
        total_venues = db.query(func.count(Venue.id)).scalar() or 0
    
    return DashboardResponse(
        total_matches=total_matches,
        total_teams=total_teams,
        total_players=total_players,
        total_venues=total_venues
    )

@router.get("", response_model=DashboardResponse)
def get_dashboard_summary(season: str = None, db: Session = Depends(get_db)):
    # Bypassing the cache decorator for dynamic queries since db Session isn't consistently hashable
    return _get_dashboard_stats.__wrapped__(db, season)
