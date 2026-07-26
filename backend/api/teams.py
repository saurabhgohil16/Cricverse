from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import asc, desc, or_, func
from typing import Optional
from uuid import UUID

from database.config import get_db
from models.schema import Team, Match, Venue, Delivery, Player
from schemas.api_schemas import TeamResponse, PaginatedResponse
from api.deps import PaginationParams, get_paginated_response

router = APIRouter(prefix="/api/teams", tags=["Teams"])

@router.get("", response_model=PaginatedResponse[TeamResponse])
def get_teams(
    name: Optional[str] = None,
    sort_by: str = Query("name", description="Field to sort by"),
    sort_order: str = Query("asc", description="Sort order (asc or desc)"),
    params: PaginationParams = Depends(),
    db: Session = Depends(get_db)
):
    query = db.query(Team)
    if name:
        query = query.filter(Team.name.ilike(f"%{name}%"))
        
    # Safeguard against invalid sort_by
    if not hasattr(Team, sort_by):
        sort_by = "name"
        
    if sort_order.lower() == "desc":
        query = query.order_by(desc(getattr(Team, sort_by)))
    else:
        query = query.order_by(asc(getattr(Team, sort_by)))
        
    total = query.count()
    items = query.offset(params.skip).limit(params.size).all()
    
    team_ids = [item.id for item in items]
    titles_query = db.query(Match.winner_id, Match.season).filter(
        Match.match_type == 'Final',
        Match.winner_id.in_(team_ids)
    ).all()
    
    titles_map = {}
    years_map = {}
    for winner_id, season in titles_query:
        titles_map[winner_id] = titles_map.get(winner_id, 0) + 1
        years_map.setdefault(winner_id, []).append(season)
    
    results = []
    for item in items:
        team_dict = {
            "id": item.id,
            "name": item.name,
            "titles": titles_map.get(item.id, 0),
            "championship_years": sorted(years_map.get(item.id, []), reverse=True)
        }
        results.append(team_dict)
    
    return get_paginated_response(results, total, params)

@router.get("/{team_id}", response_model=TeamResponse)
def get_team(team_id: UUID, db: Session = Depends(get_db)):
    team = db.query(Team).filter(Team.id == team_id).first()
    if not team:
        raise HTTPException(status_code=404, detail="Team not found")
        
    titles_query = db.query(Match.season).filter(
        Match.match_type == 'Final',
        Match.winner_id == team_id
    ).all()
    
    years = sorted([t[0] for t in titles_query], reverse=True)
    
    # Get current squad (players who played for this team in their most recent season)
    latest_season = db.query(func.max(Match.season)).filter(
        or_(Match.team1_id == team_id, Match.team2_id == team_id)
    ).scalar()
    
    current_squad = []
    if latest_season:
        batters = db.query(Player.id, Player.name).join(
            Delivery, Delivery.batter_id == Player.id
        ).join(
            Match, Match.id == Delivery.match_id
        ).filter(
            Delivery.batting_team_id == team_id,
            Match.season == latest_season
        ).distinct()
        
        bowlers = db.query(Player.id, Player.name).join(
            Delivery, Delivery.bowler_id == Player.id
        ).join(
            Match, Match.id == Delivery.match_id
        ).filter(
            Delivery.bowling_team_id == team_id,
            Match.season == latest_season
        ).distinct()
        
        squad_query = batters.union(bowlers).all()
        current_squad = [{"id": p.id, "name": p.name} for p in squad_query]
        # Sort alphabetically
        current_squad.sort(key=lambda x: x["name"])
    
    return {
        "id": team.id,
        "name": team.name,
        "titles": len(years),
        "championship_years": years,
        "current_squad": current_squad
    }


@router.get("/{team_id}/analysis")
def get_team_analysis(
    team_id: UUID, 
    season: Optional[str] = Query("All"),
    venue_id: Optional[str] = Query("All"),
    db: Session = Depends(get_db)
):
    from services.statistics import StatisticsService
    service = StatisticsService(db)
    return service.get_team_analysis(str(team_id), season, venue_id)

@router.get("/{team_id}/venues")
def get_team_venues(team_id: UUID, db: Session = Depends(get_db)):
    matches = db.query(Match.venue_id).filter(
        or_(Match.team1_id == team_id, Match.team2_id == team_id)
    ).distinct().all()
    
    venue_ids = [m[0] for m in matches if m[0] is not None]
    if not venue_ids:
        return []
        
    venues = db.query(Venue).filter(Venue.id.in_(venue_ids)).order_by(Venue.name).all()
    return venues
