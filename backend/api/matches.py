from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text
from typing import Optional
from uuid import UUID
import pandas as pd
import json

from database.config import get_db, engine
from models.schema import Match

router = APIRouter(prefix="/api/matches", tags=["Matches"])

@router.get("")
def list_matches(
    page: int = 1,
    size: int = 20,
    search: Optional[str] = None,
    season: Optional[str] = None,
    team: Optional[str] = None,
    venue: Optional[str] = None,
    city: Optional[str] = None,
    match_type: Optional[str] = None,
    sort_by: Optional[str] = "Newest",
    db: Session = Depends(get_db)
):
    base_query = """
    FROM matches m
    JOIN teams t1 ON m.team1_id = t1.id
    JOIN teams t2 ON m.team2_id = t2.id
    JOIN venues v ON m.venue_id = v.id
    LEFT JOIN teams tw ON m.toss_winner_id = tw.id
    LEFT JOIN teams w ON m.winner_id = w.id
    LEFT JOIN players p ON m.player_of_match_id = p.id
    LEFT JOIN MatchRanks mr ON m.id = mr.id
    """
    
    where_clauses = []
    params = {}
    
    if search:
        where_clauses.append("""(
            t1.name LIKE :search OR t2.name LIKE :search OR
            v.name LIKE :search OR v.city LIKE :search OR
            p.name LIKE :search OR m.cricsheet_id LIKE :search OR
            m.season LIKE :search
        )""")
        params['search'] = f"%{search}%"
        
    if season and season.lower() not in ['all', 'none', 'null']:
        where_clauses.append("m.season = :season")
        params['season'] = season
        
    if team and team.lower() not in ['all', 'none', 'null']:
        team_aliases = {
            "Delhi Capitals": ["Delhi Capitals", "Delhi Daredevils"],
            "Punjab Kings": ["Punjab Kings", "Kings XI Punjab"],
            "Royal Challengers Bengaluru": ["Royal Challengers Bengaluru", "Royal Challengers Bangalore"],
            "Rising Pune Supergiant": ["Rising Pune Supergiant", "Rising Pune Supergiants"]
        }
        aliases = team_aliases.get(team, [team])
        if len(aliases) > 1:
            where_clauses.append("(t1.name IN :team_aliases OR t2.name IN :team_aliases)")
            # SQLAlchemy text() requires tuple parameter binding via a different way, but for explicit mapping, we can use an OR clause.
            # Using IN with raw strings in where clause for simplicity, or binding.
            where_clauses.append(f"(t1.name IN ('{aliases[0]}', '{aliases[1]}') OR t2.name IN ('{aliases[0]}', '{aliases[1]}'))")
            # removing the previous append to avoid duplicates
            where_clauses.pop(-2) 
        else:
            where_clauses.append("(t1.name = :team OR t2.name = :team)")
            params['team'] = team
        
    if venue and venue.lower() not in ['all', 'none', 'null']:
        where_clauses.append("v.name = :venue")
        params['venue'] = venue
        
    if city and city.lower() not in ['all', 'none', 'null']:
        where_clauses.append("v.city = :city")
        params['city'] = city
        
    if match_type and match_type.lower() not in ['all', 'none', 'null']:
        if match_type == 'League Matches':
            where_clauses.append("m.match_type = 'T20'")
        elif match_type == 'Playoffs':
            where_clauses.append("m.match_type != 'T20'")
        else:
            where_clauses.append("m.match_type = :match_type")
            params['match_type'] = match_type
        
    order_str = " ORDER BY m.date DESC "
    match_ranks_cte = """
        MatchRanks AS (
            SELECT id, 
                   ROW_NUMBER() OVER(PARTITION BY season ORDER BY date, id) as match_number
            FROM matches
            WHERE match_type = 'T20'
        )
    """
    
    join_cte = f"WITH {match_ranks_cte}"
    
    if sort_by == "Oldest":
        order_str = " ORDER BY m.date ASC "
    elif sort_by in ["Highest Score", "Lowest Score"]:
        join_cte = f"""
        WITH {match_ranks_cte},
        MatchScores AS (
            SELECT match_id, SUM(total_runs) as max_score
            FROM deliveries
            GROUP BY match_id, inning
        ),
        MaxMatchScores AS (
            SELECT match_id, MAX(max_score) as highest_score, MIN(max_score) as lowest_score
            FROM MatchScores
            GROUP BY match_id
        )
        """
        base_query += " JOIN MaxMatchScores ms ON m.id = ms.match_id "
        if sort_by == "Lowest Score":
            where_clauses.append("m.winner_id IS NOT NULL")
            where_clauses.append("m.dls_applied = false")
            order_str = " ORDER BY ms.lowest_score ASC "
        else:
            order_str = " ORDER BY ms.highest_score DESC "

    where_str = " WHERE " + " AND ".join(where_clauses) if where_clauses else ""
    count_query = f"{join_cte} SELECT COUNT(m.id) as total {base_query} {where_str}"
    
    select_cols = """
        m.id, m.date, m.season, 
        CASE 
            WHEN m.match_type = 'T20' THEN 'Match ' || mr.match_number
            ELSE m.match_type 
        END as match_type,
        m.team1_id, m.team2_id,
        t1.name as team1_name, t2.name as team2_name,
        v.name as venue_name, v.city,
        tw.name as toss_winner, m.toss_decision,
        w.name as winner, m.win_by_runs, m.win_by_wickets,
        p.name as player_of_match
    """
    if sort_by in ["Highest Score", "Lowest Score"]:
        select_cols += ", ms.highest_score "
        
    select_query = f"{join_cte} SELECT {select_cols} {base_query} {where_str} {order_str} LIMIT :limit OFFSET :offset"
    params['limit'] = size
    params['offset'] = (page - 1) * size
    
    with db.connection() as conn:
        total = pd.read_sql(text(count_query), conn, params=params).iloc[0]['total']
        df = pd.read_sql(text(select_query), conn, params=params)
        
        if not df.empty:
            match_ids = df['id'].tolist()
            match_ids_str = ",".join(f"'{mid}'" for mid in match_ids)
            
            scores_query = f"""
                SELECT match_id, inning, SUM(total_runs) as runs, SUM(CASE WHEN is_wicket = true THEN 1 ELSE 0 END) as wickets 
                FROM deliveries 
                WHERE match_id IN ({match_ids_str}) 
                GROUP BY match_id, inning
            """
            scores_df = pd.read_sql(text(scores_query), conn)
            
            df['team1_runs'] = None
            df['team1_wickets'] = None
            df['team2_runs'] = None
            df['team2_wickets'] = None
            
            for idx, row in df.iterrows():
                if row['toss_winner'] == row['team1_name']:
                    batted_first = 'team1' if row['toss_decision'] == 'bat' else 'team2'
                else:
                    batted_first = 'team2' if row['toss_decision'] == 'bat' else 'team1'
                
                m_scores = scores_df[scores_df['match_id'] == row['id']]
                in1 = m_scores[m_scores['inning'] == 1]
                in2 = m_scores[m_scores['inning'] == 2]
                
                if not in1.empty:
                    if batted_first == 'team1':
                        df.at[idx, 'team1_runs'] = in1['runs'].values[0]
                        df.at[idx, 'team1_wickets'] = in1['wickets'].values[0]
                    else:
                        df.at[idx, 'team2_runs'] = in1['runs'].values[0]
                        df.at[idx, 'team2_wickets'] = in1['wickets'].values[0]
                        
                if not in2.empty:
                    if batted_first == 'team1':
                        df.at[idx, 'team2_runs'] = in2['runs'].values[0]
                        df.at[idx, 'team2_wickets'] = in2['wickets'].values[0]
                    else:
                        df.at[idx, 'team1_runs'] = in2['runs'].values[0]
                        df.at[idx, 'team1_wickets'] = in2['wickets'].values[0]
        
    import uuid
    for col in df.columns:
        if df[col].dtype == 'object':
            df[col] = df[col].apply(lambda x: str(x) if isinstance(x, uuid.UUID) else x)
            
    return {
        "items": json.loads(df.to_json(orient="records", date_format="iso")),
        "total": int(total),
        "page": page,
        "size": size,
        "pages": int((total + size - 1) // size)
    }

@router.get("/{match_id}")
def get_match_summary(match_id: UUID, db: Session = Depends(get_db)):
    # Fetch Match details with teams and venue
    query = """
    WITH match_ranks AS (
        SELECT id, 
               ROW_NUMBER() OVER(PARTITION BY season ORDER BY date, id) as match_number
        FROM matches
        WHERE match_type = 'T20'
    )
    SELECT 
        m.id, m.date, m.season, 
        CASE 
            WHEN m.match_type = 'T20' THEN 'Match ' || mr.match_number
            ELSE m.match_type 
        END as match_type,
        m.team1_id, m.team2_id,
        t1.name as team1_name, t2.name as team2_name,
        v.name as venue_name, v.city,
        tw.name as toss_winner, m.toss_decision,
        w.name as winner, m.win_by_runs, m.win_by_wickets,
        p.name as player_of_match
    FROM matches m
    JOIN teams t1 ON m.team1_id = t1.id
    JOIN teams t2 ON m.team2_id = t2.id
    JOIN venues v ON m.venue_id = v.id
    LEFT JOIN teams tw ON m.toss_winner_id = tw.id
    LEFT JOIN teams w ON m.winner_id = w.id
    LEFT JOIN players p ON m.player_of_match_id = p.id
    LEFT JOIN match_ranks mr ON m.id = mr.id
    WHERE m.id = :match_id
    """
    
    with db.connection() as conn:
        df = pd.read_sql(text(query), conn, params={"match_id": str(match_id)})
        
    if df.empty:
        raise HTTPException(status_code=404, detail="Match not found")
        
    return df.iloc[0].to_dict()

@router.get("/{match_id}/scorecard")
def get_match_scorecard(match_id: UUID, db: Session = Depends(get_db)):
    # 1. Batting Card
    batting_query = """
    SELECT 
        d.inning,
        t.name as team_name,
        p.id as batter_id,
        p.name as batter,
        SUM(d.batter_runs) as runs,
        COUNT(CASE WHEN d.is_wides = 0 THEN 1 END) as balls,
        SUM(CASE WHEN d.batter_runs = 4 THEN 1 ELSE 0 END) as fours,
        SUM(CASE WHEN d.batter_runs = 6 THEN 1 ELSE 0 END) as sixes,
        MAX(CASE WHEN d.is_wicket = true AND d.player_dismissed_id = p.id THEN d.dismissal_kind ELSE NULL END) as dismissal
    FROM deliveries d
    JOIN players p ON d.batter_id = p.id
    JOIN teams t ON d.batting_team_id = t.id
    WHERE d.match_id = :match_id
    GROUP BY d.inning, t.name, p.name, p.id
    ORDER BY d.inning, MIN(d.over * 10 + d.ball)
    """
    
    # 2. Bowling Card
    bowling_query = """
    SELECT 
        d.inning,
        t.name as bowling_team,
        p.id as bowler_id,
        p.name as bowler,
        COUNT(CASE WHEN d.is_wides = 0 AND d.is_noballs = 0 THEN 1 END) as legal_balls,
        SUM(d.total_runs) as runs_conceded,
        SUM(CASE WHEN d.is_wicket = true AND d.dismissal_kind NOT IN ('run out', 'retired hurt', 'obstructing the field') THEN 1 ELSE 0 END) as wickets,
        SUM(d.is_wides) as wides,
        SUM(d.is_noballs) as noballs
    FROM deliveries d
    JOIN players p ON d.bowler_id = p.id
    JOIN teams t ON d.bowling_team_id = t.id
    WHERE d.match_id = :match_id
    GROUP BY d.inning, t.name, p.name, p.id
    ORDER BY d.inning, MIN(d.over * 10 + d.ball)
    """
    
    extra_query = """
    SELECT 
        d.inning, d.over, d.ball, d.total_runs, d.extra_runs, d.is_wicket,
        p_out.id as player_out_id, p_out.name as player_out, t.name as batting_team
    FROM deliveries d
    LEFT JOIN players p_out ON d.player_dismissed_id = p_out.id
    JOIN teams t ON d.batting_team_id = t.id
    WHERE d.match_id = :match_id
    ORDER BY d.inning, d.over, d.ball
    """
    
    with db.connection() as conn:
        bat_df = pd.read_sql(text(batting_query), conn, params={"match_id": str(match_id)})
        bowl_df = pd.read_sql(text(bowling_query), conn, params={"match_id": str(match_id)})
        extra_df = pd.read_sql(text(extra_query), conn, params={"match_id": str(match_id)})
        
    # Process Data
    batting_card = {1: [], 2: []}
    bowling_card = {1: [], 2: []}
    
    fow = {1: [], 2: []}
    innings_summary = {1: None, 2: None}
    
    for _, row in bat_df.iterrows():
        in_num = row['inning']
        if in_num in batting_card:
            batting_card[in_num].append({
                "batter": row['batter'],
                "batter_id": row['batter_id'],
                "dismissal": "not out" if pd.isna(row['dismissal']) else str(row['dismissal']).replace('_', ' ').title(),
                "runs": int(row['runs']),
                "balls": int(row['balls']),
                "fours": int(row['fours']),
                "sixes": int(row['sixes']),
                "strike_rate": round((row['runs'] / max(1, row['balls'])) * 100, 2)
            })
            
    for _, row in bowl_df.iterrows():
        in_num = row['inning']
        overs = row['legal_balls'] // 6
        remainder = row['legal_balls'] % 6
        if in_num in bowling_card:
            bowling_card[in_num].append({
                "bowler": row['bowler'],
                "bowler_id": row['bowler_id'],
                "overs": f"{int(overs)}.{int(remainder)}",
                "runs": int(row['runs_conceded']),
                "wickets": int(row['wickets']),
                "wides": int(row['wides']),
                "noballs": int(row['noballs']),
                "economy": round(row['runs_conceded'] / max(1, (overs + remainder/6)), 2)
            })
            
    for inning in [1, 2]:
        idf = extra_df[extra_df['inning'] == inning]
        if idf.empty: continue
        
        score = 0
        wickets = 0
        extras = 0
        team_name = idf['batting_team'].iloc[0]
        
        for _, row in idf.iterrows():
            score += row['total_runs']
            extras += row['extra_runs']
            if row['is_wicket']:
                wickets += 1
                fow[inning].append({
                    'score': int(score),
                    'wicket_num': int(wickets),
                    'over': int(row['over']),
                    'ball': int(row['ball']),
                    'player_out_id': row['player_out_id'] if pd.notna(row['player_out_id']) else None,
                    'player_out': row['player_out'] if pd.notna(row['player_out']) else None
                })
                
        overs = idf['over'].max() + (idf['ball'].max() / 10.0) if not idf.empty else 0
        
        innings_summary[inning] = {
            'team': team_name,
            'runs': int(score),
            'wickets': int(wickets),
            'overs': float(overs),
            'extras': int(extras)
        }
            
    return {
        "batting": batting_card,
        "bowling": bowling_card,
        "fow": fow,
        "innings": innings_summary
    }

@router.get("/{match_id}/timeline")
def get_match_timeline(match_id: UUID, db: Session = Depends(get_db)):
    # Over-by-over aggregation
    query = """
    SELECT 
        inning,
        over,
        SUM(total_runs) as runs,
        SUM(CASE WHEN is_wicket = true THEN 1 ELSE 0 END) as wickets
    FROM deliveries
    WHERE match_id = :match_id
    GROUP BY inning, over
    ORDER BY inning, over
    """
    
    with db.connection() as conn:
        df = pd.read_sql(text(query), conn, params={"match_id": str(match_id)})
        
    timeline = {1: [], 2: []}
    cumulative = {1: 0, 2: 0}
    cum_wickets = {1: 0, 2: 0}
    
    for _, row in df.iterrows():
        inning = int(row['inning'])
        over = int(row['over'])
        runs = int(row['runs'])
        w = int(row['wickets'])
        
        if inning in cumulative:
            cumulative[inning] += runs
            cum_wickets[inning] += w
            
            timeline[inning].append({
                "over": over + 1,  # 1-indexed for display
                "runs_in_over": runs,
                "wickets_in_over": w,
                "total_score": cumulative[inning],
                "total_wickets": cum_wickets[inning]
            })
            
    return timeline

@router.get("/{match_id}/past-matchups")
def get_past_matchups(match_id: UUID, db: Session = Depends(get_db)):
    query = """
    WITH current_match AS (
        SELECT id, date, team1_id, team2_id, venue_id
        FROM matches
        WHERE id = :match_id
    ),
    match_ranks AS (
        SELECT id, 
               ROW_NUMBER() OVER(PARTITION BY season ORDER BY date, id) as match_number
        FROM matches
        WHERE match_type = 'T20'
    )
    SELECT 
        m.id, m.date, m.season, 
        CASE 
            WHEN m.match_type = 'T20' THEN 'Match ' || mr.match_number
            ELSE m.match_type 
        END as match_type,
        t1.name as team1_name, t2.name as team2_name,
        v.name as venue_name, v.city,
        w.name as winner, m.win_by_runs, m.win_by_wickets
    FROM matches m
    JOIN current_match cm ON 1=1
    JOIN teams t1 ON m.team1_id = t1.id
    JOIN teams t2 ON m.team2_id = t2.id
    JOIN venues v ON m.venue_id = v.id
    LEFT JOIN teams w ON m.winner_id = w.id
    LEFT JOIN match_ranks mr ON m.id = mr.id
    WHERE m.id != cm.id 
      AND ((m.team1_id = cm.team1_id AND m.team2_id = cm.team2_id) OR (m.team1_id = cm.team2_id AND m.team2_id = cm.team1_id))
    ORDER BY m.date DESC
    """

    with db.connection() as conn:
        df = pd.read_sql(text(query), conn, params={"match_id": str(match_id)})
        
    df['date'] = df['date'].astype(str)
    
    import uuid
    for col in df.columns:
        if df[col].dtype == 'object':
            df[col] = df[col].apply(lambda x: str(x) if isinstance(x, uuid.UUID) else x)
            
    return json.loads(df.to_json(orient="records", date_format="iso"))
