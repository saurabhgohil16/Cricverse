from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import asc, desc
from typing import Optional
from uuid import UUID

from database.config import get_db
from models.schema import Player
from schemas.api_schemas import PlayerResponse, PaginatedResponse
from api.deps import PaginationParams, get_paginated_response

router = APIRouter(prefix="/api/players", tags=["Players"])

@router.get("", response_model=PaginatedResponse[PlayerResponse])
def get_players(
    name: Optional[str] = None,
    team_id: Optional[str] = None,
    role: Optional[str] = None,
    sort_by: str = Query("name", description="Field to sort by"),
    sort_order: str = Query("asc", description="Sort order (asc or desc)"),
    params: PaginationParams = Depends(),
    db: Session = Depends(get_db)
):
    from sqlalchemy import text
    import uuid
    
    base_sql = """
        WITH LastMatches AS (
            SELECT batter_id as player_id, batting_team_id as team_id, m.date as match_date
            FROM deliveries d JOIN matches m ON d.match_id = m.id
            UNION
            SELECT bowler_id as player_id, bowling_team_id as team_id, m.date as match_date
            FROM deliveries d JOIN matches m ON d.match_id = m.id
        ),
        RankedTeams AS (
            SELECT player_id, team_id, match_date,
                   ROW_NUMBER() OVER(PARTITION BY player_id ORDER BY match_date DESC) as rn
            FROM LastMatches
        ),
        TeamFilter AS (
            SELECT player_id FROM RankedTeams WHERE rn = 1 AND team_id = :team_id
        ),
        Batting AS (
            SELECT batter_id as player_id, SUM(batter_runs) as runs, COUNT(match_id) as balls_faced
            FROM deliveries GROUP BY batter_id
        ),
        Bowling AS (
            SELECT bowler_id as player_id, 
                   SUM(CASE WHEN is_wicket = true AND dismissal_kind NOT IN ('run out', 'retired hurt', 'obstructing the field') THEN 1 ELSE 0 END) as wickets,
                   COUNT(match_id) as balls_bowled
            FROM deliveries GROUP BY bowler_id
        ),
        PlayerStats AS (
            SELECT p.id, p.name, p.registry_id, 
                   COALESCE(b1.runs, 0) as runs, 
                   COALESCE(b2.wickets, 0) as wickets, 
                   COALESCE(b1.balls_faced, 0) as balls_faced, 
                   COALESCE(b2.balls_bowled, 0) as balls_bowled,
                   CASE 
                     WHEN COALESCE(b1.runs, 0) >= 500 AND COALESCE(b2.wickets, 0) >= 20 THEN 'All-Rounder'
                     WHEN COALESCE(b1.runs, 0) >= 1000 AND COALESCE(b2.wickets, 0) < 20 THEN 'Batsman'
                     WHEN COALESCE(b2.wickets, 0) >= 30 THEN 'Bowler'
                     WHEN COALESCE(b2.balls_bowled, 0) > COALESCE(b1.balls_faced, 0) * 1.2 THEN 'Bowler'
                     WHEN COALESCE(b1.balls_faced, 0) > COALESCE(b2.balls_bowled, 0) * 3 THEN 'Batsman'
                     WHEN COALESCE(b2.balls_bowled, 0) > 60 AND COALESCE(b1.balls_faced, 0) > 60 THEN 'All-Rounder'
                     WHEN COALESCE(b2.balls_bowled, 0) > COALESCE(b1.balls_faced, 0) THEN 'Bowler'
                     ELSE 'Batsman'
                   END as role
            FROM players p
            LEFT JOIN Batting b1 ON p.id = b1.player_id
            LEFT JOIN Bowling b2 ON p.id = b2.player_id
            {where_clause}
        )
        SELECT id, name, registry_id, runs, wickets, role
        FROM PlayerStats
        {role_filter_clause}
        ORDER BY {order_by}
    """
    
    where_conditions = []
    sql_params = {}
    
    if name:
        where_conditions.append("p.name LIKE :name")
        sql_params["name"] = f"%{name}%"
        
    if team_id and team_id.lower() not in ['all', 'none', 'null']:
        where_conditions.append("p.id IN (SELECT player_id FROM TeamFilter)")
        sql_params["team_id"] = team_id.replace('-', '')
    else:
        sql_params["team_id"] = None
        
    where_clause = "WHERE " + " AND ".join(where_conditions) if where_conditions else ""
    
    role_filter_clause = ""
    if role and role.lower() not in ['all roles', 'none', 'null', 'all']:
        role_filter_clause = "WHERE role = :role"
        sql_params["role"] = role
        
    valid_sort_cols = {"name": "name", "runs": "runs", "wickets": "wickets"}
    sort_col = valid_sort_cols.get(sort_by, "name")
    sort_dir = "DESC" if sort_order.lower() == "desc" else "ASC"
    order_by_clause = f"{sort_col} {sort_dir}"
    
    final_sql = base_sql.format(
        where_clause=where_clause,
        role_filter_clause=role_filter_clause,
        order_by=order_by_clause
    )
    
    result = db.execute(text(final_sql), sql_params).fetchall()
    total = len(result)
    
    items = result[params.skip : params.skip + params.size]
    
    response_items = []
    for row in items:
        # Depending on sqlalchemy version and query, row elements can be accessed by index
        response_items.append({
            "id": uuid.UUID(row[0]),
            "name": row[1],
            "registry_id": row[2],
            "team": None,
            "runs": row[3],
            "wickets": row[4],
            "role": row[5]
        })
        
    return get_paginated_response(response_items, total, params)

@router.get("/{player_id}", response_model=PlayerResponse)
def get_player(player_id: UUID, db: Session = Depends(get_db)):
    player = db.query(Player).filter(Player.id == player_id).first()
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
        
    from sqlalchemy import text
    raw_sql = text("""
        WITH LastMatches AS (
            SELECT batting_team_id as team_id, m.date as match_date
            FROM deliveries d
            JOIN matches m ON d.match_id = m.id
            WHERE d.batter_id = :player_id
            UNION
            SELECT bowling_team_id as team_id, m.date as match_date
            FROM deliveries d
            JOIN matches m ON d.match_id = m.id
            WHERE d.bowler_id = :player_id
        ),
        RankedTeams AS (
            SELECT team_id, match_date,
                   ROW_NUMBER() OVER(ORDER BY match_date DESC) as rn
            FROM LastMatches
        ),
        Batting AS (
            SELECT SUM(batter_runs) as runs, COUNT(match_id) as balls_faced
            FROM deliveries
            WHERE batter_id = :player_id
        ),
        Bowling AS (
            SELECT SUM(CASE WHEN is_wicket = true AND dismissal_kind NOT IN ('run out', 'retired hurt', 'obstructing the field') THEN 1 ELSE 0 END) as wickets,
                   COUNT(match_id) as balls_bowled
            FROM deliveries
            WHERE bowler_id = :player_id
        )
        SELECT 
            (SELECT t.name FROM RankedTeams r JOIN teams t ON r.team_id = t.id WHERE r.rn = 1) as team_name,
            (SELECT runs FROM Batting) as runs,
            (SELECT wickets FROM Bowling) as wickets,
            (SELECT balls_bowled FROM Bowling) as balls_bowled,
            (SELECT balls_faced FROM Batting) as balls_faced
    """)
    result = db.execute(raw_sql, {"player_id": player_id.hex}).first()
    
    team_name = result[0] if result else None
    runs = result[1] or 0 if result else 0
    wickets = result[2] or 0 if result else 0
    balls_bowled = result[3] or 0 if result else 0
    balls_faced = result[4] or 0 if result else 0
    
    if runs >= 500 and wickets >= 20:
        role = 'All-Rounder'
    elif runs >= 1000 and wickets < 20:
        role = 'Batsman'
    elif wickets >= 30:
        role = 'Bowler'
    elif balls_bowled > balls_faced * 1.2:
        role = 'Bowler'
    elif balls_faced > balls_bowled * 3:
        role = 'Batsman'
    elif balls_bowled > 60 and balls_faced > 60:
        role = 'All-Rounder'
    elif balls_bowled > balls_faced:
        role = 'Bowler'
    else:
        role = 'Batsman'
    
    past_teams_sql = text("""
        SELECT t.name, COUNT(DISTINCT all_teams.season) as seasons_played, 
               MIN(all_teams.season) as first_season, MAX(all_teams.season) as last_season
        FROM (
            SELECT batting_team_id as team_id, m.season FROM deliveries d JOIN matches m ON d.match_id = m.id WHERE d.batter_id = :player_id
            UNION
            SELECT bowling_team_id as team_id, m.season FROM deliveries d JOIN matches m ON d.match_id = m.id WHERE d.bowler_id = :player_id
        ) as all_teams
        JOIN teams t ON all_teams.team_id = t.id
        GROUP BY t.name
        ORDER BY last_season DESC
    """)
    past_teams_result = db.execute(past_teams_sql, {"player_id": player_id.hex}).fetchall()
    past_teams = [
        {
            "team": row[0],
            "seasons_played": row[1],
            "first_season": row[2],
            "last_season": row[3]
        }
        for row in past_teams_result
    ] if past_teams_result else []
    
    return {
        "id": player.id,
        "name": player.name,
        "registry_id": player.registry_id,
        "team": team_name,
        "role": role,
        "runs": runs,
        "wickets": wickets,
        "past_teams": past_teams
    }


@router.get("/{player_id}/analysis")
def get_player_analysis(
    player_id: UUID, 
    season: Optional[str] = Query("All"),
    db: Session = Depends(get_db)
):
    from services.statistics import StatisticsService
    service = StatisticsService(db)
    return service.get_player_analysis(str(player_id), season)
