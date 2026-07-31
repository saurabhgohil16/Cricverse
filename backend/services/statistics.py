import time
import pandas as pd
from sqlalchemy import func, desc, case
from sqlalchemy.orm import Session
from models.schema import Match, Delivery, Team, Player, Venue
from database.config import engine

_CACHE = {}
_CACHE_TTL = 0  # 1 hour
# Cache cleared for team merge

def _get_cached(key, compute_fn):
    now = time.time()
    if key in _CACHE:
        val, ts = _CACHE[key]
        if now - ts < _CACHE_TTL:
            return val
    val = compute_fn()
    _CACHE[key] = (val, now)
    return val

class StatisticsService:
    def __init__(self, db: Session):
        self.db = db

    def get_most_successful_teams(self, season: str = None):
        def compute():
            query = self.db.query(
                Team.id, Team.name, func.count(Match.id).label("wins")
            ).join(Match, Match.winner_id == Team.id)
            
            if season and season.lower() not in ['all', 'none', 'null']:
                query = query.filter(Match.season == season)
                
            results = query.group_by(Team.id).order_by(desc("wins")).all()
            return [{"team_id": r[0].hex, "team": r[1], "wins": r[2]} for r in results]
        return _get_cached(f"most_successful_teams_{season}", compute)

    def get_top_run_scorers(self, limit: int = 10, season: str = None):
        def compute():
            query = """
            SELECT p.id as player_id, p.name as player, SUM(d.batter_runs) as runs,
                   (SELECT t.name FROM deliveries d2 JOIN matches m2 ON d2.match_id = m2.id JOIN teams t ON d2.batting_team_id = t.id
                    WHERE d2.batter_id = p.id {season_cond} 
                    ORDER BY m2.date DESC LIMIT 1) as team
            FROM deliveries d
            JOIN players p ON d.batter_id = p.id
            JOIN matches m ON d.match_id = m.id
            """
            season_cond = ""
            params = {}
            if season and season.lower() not in ['all', 'none', 'null']:
                query += " WHERE m.season = :season "
                season_cond = " AND m2.season = :season "
                params["season"] = season
                
            query = query.format(season_cond=season_cond)
            query += """
            GROUP BY p.id, p.name
            ORDER BY runs DESC
            LIMIT :limit
            """
            params["limit"] = limit
            
            from sqlalchemy import text
            with self.db.connection() as conn:
                df = pd.read_sql(text(query), conn, params=params)
            return df.to_dict(orient="records")
        return _get_cached(f"top_run_scorers_{limit}_{season}", compute)

    def get_top_wicket_takers(self, limit: int = 10, season: str = None):
        def compute():
            query = """
            SELECT p.id as player_id, p.name as player, 
                   SUM(CASE WHEN d.is_wicket = true AND d.dismissal_kind NOT IN ('run out', 'retired hurt', 'obstructing the field') THEN 1 ELSE 0 END) as wickets,
                   (SELECT t.name FROM deliveries d2 JOIN matches m2 ON d2.match_id = m2.id JOIN teams t ON d2.bowling_team_id = t.id
                    WHERE d2.bowler_id = p.id {season_cond} 
                    ORDER BY m2.date DESC LIMIT 1) as team
            FROM deliveries d
            JOIN players p ON d.bowler_id = p.id
            JOIN matches m ON d.match_id = m.id
            """
            season_cond = ""
            params = {}
            if season and season.lower() not in ['all', 'none', 'null']:
                query += " WHERE m.season = :season "
                season_cond = " AND m2.season = :season "
                params["season"] = season
                
            query = query.format(season_cond=season_cond)
            query += """
            GROUP BY p.id, p.name
            ORDER BY wickets DESC
            LIMIT :limit
            """
            params["limit"] = limit
            
            from sqlalchemy import text
            with self.db.connection() as conn:
                df = pd.read_sql(text(query), conn, params=params)
            
            # Filter out players with 0 wickets
            df = df[df['wickets'] > 0]
            return df.to_dict(orient="records")
        return _get_cached(f"top_wicket_takers_{limit}_{season}", compute)

    def get_most_sixes(self, season: str = None):
        def compute():
            query = """
            SELECT p.id as player_id, p.name as player, t.name as team,
                   SUM(CASE WHEN d.batter_runs = 6 THEN 1 ELSE 0 END) as sixes
            FROM deliveries d
            JOIN matches m ON d.match_id = m.id
            JOIN players p ON d.batter_id = p.id
            JOIN teams t ON d.batting_team_id = t.id
            """
            
            params = {}
            if season and season.lower() not in ['all', 'none', 'null']:
                query += " WHERE m.season = :season "
                params["season"] = season
                
            query += """
            GROUP BY p.id, p.name, t.name
            ORDER BY sixes DESC
            LIMIT 5
            """
            from sqlalchemy import text
            with self.db.connection() as conn:
                df = pd.read_sql(text(query), conn, params=params)
            
            return df.to_dict(orient="records")
        return _get_cached(f"most_sixes_{season}", compute)

    def get_most_dot_balls(self, season: str = None):
        def compute():
            query = """
            SELECT p.id as player_id, p.name as player, t.name as team, 
                   SUM(CASE WHEN d.total_runs = 0 AND d.is_wides = 0 AND d.is_noballs = 0 THEN 1 ELSE 0 END) as dot_balls
            FROM deliveries d
            JOIN matches m ON d.match_id = m.id
            JOIN players p ON d.bowler_id = p.id
            JOIN teams t ON d.bowling_team_id = t.id
            """
            
            params = {}
            if season and season.lower() not in ['all', 'none', 'null']:
                query += " WHERE m.season = :season "
                params["season"] = season
                
            query += """
            GROUP BY p.id, p.name, t.name
            ORDER BY dot_balls DESC
            LIMIT 5
            """
            from sqlalchemy import text
            with self.db.connection() as conn:
                df = pd.read_sql(text(query), conn, params=params)
                
            return df.to_dict(orient="records")
        return _get_cached(f"most_dot_balls_{season}", compute)

    def get_most_fours(self, season: str = None):
        def compute():
            query = """
            SELECT p.id as player_id, p.name as player, t.name as team,
                   SUM(CASE WHEN d.batter_runs = 4 THEN 1 ELSE 0 END) as fours
            FROM deliveries d
            JOIN matches m ON d.match_id = m.id
            JOIN players p ON d.batter_id = p.id
            JOIN teams t ON d.batting_team_id = t.id
            """
            
            params = {}
            if season and season.lower() not in ['all', 'none', 'null']:
                query += " WHERE m.season = :season "
                params["season"] = season
                
            query += """
            GROUP BY p.id, p.name, t.name
            ORDER BY fours DESC
            LIMIT 5
            """
            from sqlalchemy import text
            with self.db.connection() as conn:
                df = pd.read_sql(text(query), conn, params=params)
            
            return df.to_dict(orient="records")
        return _get_cached(f"most_fours_{season}", compute)

    def get_lowest_economy(self, season: str = None):
        def compute():
            # Filter minimum balls and wickets based on season vs all-time career
            if season and season.lower() not in ['all', 'none', 'null']:
                min_balls = 120  # 20 overs per season
                min_wickets = 10
            else:
                min_balls = 1500 # 250 overs career
                min_wickets = 50
                
            query = """
            SELECT p.id as player_id, p.name as player, t.name as team, 
                   SUM(d.batter_runs + d.is_wides + d.is_noballs) as runs_conceded,
                   SUM(CASE WHEN d.is_wides = 0 AND d.is_noballs = 0 THEN 1 ELSE 0 END) as legal_balls,
                   SUM(CASE WHEN d.is_wicket = true AND d.dismissal_kind NOT IN ('run out', 'retired hurt', 'obstructing the field') THEN 1 ELSE 0 END) as wickets
            FROM deliveries d
            JOIN matches m ON d.match_id = m.id
            JOIN players p ON d.bowler_id = p.id
            JOIN teams t ON d.bowling_team_id = t.id
            """
            
            params = {}
            if season and season.lower() not in ['all', 'none', 'null']:
                query += " WHERE m.season = :season "
                params["season"] = season
                
            query += f"""
            GROUP BY p.id, p.name, t.name
            HAVING SUM(CASE WHEN d.is_wides = 0 AND d.is_noballs = 0 THEN 1 ELSE 0 END) >= {min_balls} 
               AND SUM(CASE WHEN d.is_wicket = true AND d.dismissal_kind NOT IN ('run out', 'retired hurt', 'obstructing the field') THEN 1 ELSE 0 END) >= {min_wickets}
            """
            from sqlalchemy import text
            with self.db.connection() as conn:
                df = pd.read_sql(text(query), conn, params=params)
                
            if df.empty: return []
            
            df['economy'] = (df['runs_conceded'] / (df['legal_balls'] / 6.0)).round(2)
            # Sort by economy ascending
            df = df.sort_values('economy').head(5)
            
            return df.to_dict(orient="records")
        return _get_cached(f"lowest_economy_{season}", compute)

    def get_orange_cap_winners(self, season: str = None):
        def compute():
            if season and season.lower() not in ['all', 'none', 'null']:
                query = """
                SELECT p.id as player_id, p.name, t.name as team, SUM(d.batter_runs) as total_runs,
                       ROUND((SUM(d.batter_runs) * 100.0 / NULLIF(COUNT(d.match_id), 0)), 2) as strike_rate
                FROM deliveries d
                JOIN players p ON d.batter_id = p.id
                JOIN matches m ON d.match_id = m.id
                JOIN teams t ON d.batting_team_id = t.id
                WHERE m.season = :season
                GROUP BY p.id, p.name, t.name
                ORDER BY total_runs DESC
                LIMIT 5
                """
                params = {"season": season}
            else:
                query = """
                WITH SeasonStats AS (
                    SELECT m.season, p.id as player_id, p.name, t.name as team, SUM(d.batter_runs) as total_runs, 
                           (SUM(d.batter_runs) * 100.0 / NULLIF(COUNT(d.match_id), 0)) as strike_rate,
                           ROW_NUMBER() OVER(PARTITION BY m.season ORDER BY SUM(d.batter_runs) DESC) as rn
                    FROM deliveries d
                    JOIN players p ON d.batter_id = p.id
                    JOIN matches m ON d.match_id = m.id
                    JOIN teams t ON d.batting_team_id = t.id
                    GROUP BY m.season, p.id, p.name, t.name
                )
                SELECT season, player_id, name, team, total_runs, ROUND(strike_rate, 2) as strike_rate
                FROM SeasonStats
                WHERE rn = 1
                ORDER BY season DESC
                """
                params = {}
                
            from sqlalchemy import text
            with self.db.connection() as conn:
                df = pd.read_sql(text(query), conn, params=params)
                
            return df.to_dict(orient="records")
        return _get_cached(f"orange_cap_{season}", compute)

    def get_purple_cap_winners(self, season: str = None):
        def compute():
            if season and season.lower() not in ['all', 'none', 'null']:
                query = """
                SELECT p.id as player_id, p.name, t.name as team, 
                       SUM(CASE WHEN d.is_wicket = true AND d.dismissal_kind NOT IN ('run out', 'retired hurt', 'obstructing the field') THEN 1 ELSE 0 END) as total_wickets,
                       ROUND((SUM(d.batter_runs + d.is_wides + d.is_noballs) / (SUM(CASE WHEN d.is_wides = 0 AND d.is_noballs = 0 THEN 1 ELSE 0 END) / 6.0)), 2) as economy
                FROM deliveries d
                JOIN players p ON d.bowler_id = p.id
                JOIN matches m ON d.match_id = m.id
                JOIN teams t ON d.bowling_team_id = t.id
                WHERE m.season = :season
                GROUP BY p.id, p.name, t.name
                ORDER BY total_wickets DESC, economy ASC
                LIMIT 5
                """
                params = {"season": season}
            else:
                query = """
                WITH SeasonStats AS (
                    SELECT m.season, p.id as player_id, p.name, t.name as team, 
                           SUM(CASE WHEN d.is_wicket = true AND d.dismissal_kind NOT IN ('run out', 'retired hurt', 'obstructing the field') THEN 1 ELSE 0 END) as total_wickets,
                           (SUM(d.batter_runs + d.is_wides + d.is_noballs) / NULLIF((SUM(CASE WHEN d.is_wides = 0 AND d.is_noballs = 0 THEN 1 ELSE 0 END) / 6.0), 0)) as economy,
                           ROW_NUMBER() OVER(PARTITION BY m.season ORDER BY SUM(CASE WHEN d.is_wicket = true AND d.dismissal_kind NOT IN ('run out', 'retired hurt', 'obstructing the field') THEN 1 ELSE 0 END) DESC, (SUM(d.batter_runs + d.is_wides + d.is_noballs) / NULLIF((SUM(CASE WHEN d.is_wides = 0 AND d.is_noballs = 0 THEN 1 ELSE 0 END) / 6.0), 0)) ASC) as rn
                    FROM deliveries d
                    JOIN players p ON d.bowler_id = p.id
                    JOIN matches m ON d.match_id = m.id
                    JOIN teams t ON d.bowling_team_id = t.id
                    GROUP BY m.season, p.id, p.name, t.name
                )
                SELECT season, player_id, name, team, total_wickets, ROUND(economy, 2) as economy
                FROM SeasonStats
                WHERE rn = 1
                ORDER BY season DESC
                """
                params = {}
                
            from sqlalchemy import text
            with self.db.connection() as conn:
                df = pd.read_sql(text(query), conn, params=params)
                
            return df.to_dict(orient="records")
        return _get_cached(f"purple_cap_{season}", compute)

    def get_highest_scores(self, limit: int = 10, season: str = None):
        def compute():
            query = """
            WITH MatchScores AS (
                SELECT 
                    m.id as match_id,
                    m.season,
                    t1.id as team_id,
                    t1.name as team,
                    t2.name as opposition,
                    SUM(d.total_runs) as score
                FROM deliveries d
                JOIN matches m ON d.match_id = m.id
                JOIN teams t1 ON d.batting_team_id = t1.id
                JOIN teams t2 ON (CASE WHEN m.team1_id = t1.id THEN m.team2_id ELSE m.team1_id END) = t2.id
            """
            
            params = {}
            if season and season.lower() not in ['all', 'none', 'null']:
                query += " WHERE m.season = :season "
                params["season"] = season
                
            query += """
                GROUP BY m.id, d.inning, t1.id, t1.name, t2.name, m.season
            ),
            RankedScores AS (
                SELECT 
                    team_id,
                    team,
                    opposition,
                    score,
                    season,
                    ROW_NUMBER() OVER(PARTITION BY team ORDER BY score DESC) as rn
                FROM MatchScores
            )
            SELECT team_id, team, opposition, score, season
            FROM RankedScores
            WHERE rn = 1
            ORDER BY score DESC
            LIMIT :limit
            """
            params["limit"] = limit
            
            from sqlalchemy import text
            with self.db.connection() as conn:
                df = pd.read_sql(text(query), conn, params=params)
            return df.to_dict(orient="records")
        return _get_cached(f"highest_scores_{limit}_{season}", compute)

    def get_lowest_scores(self, limit: int = 10, season: str = None):
        def compute():
            query = """
            WITH MatchScores AS (
                SELECT 
                    m.id as match_id,
                    m.season,
                    t1.id as team_id,
                    t1.name as team,
                    t2.name as opposition,
                    SUM(d.total_runs) as score
                FROM deliveries d
                JOIN matches m ON d.match_id = m.id
                JOIN teams t1 ON d.batting_team_id = t1.id
                JOIN teams t2 ON (CASE WHEN m.team1_id = t1.id THEN m.team2_id ELSE m.team1_id END) = t2.id
                GROUP BY m.id, d.inning, t1.id, t1.name, t2.name, m.season
                HAVING MAX(d.over) > 5
            )
            """
            
            params = {}
            if season and season.lower() not in ['all', 'none', 'null']:
                query += " , FilteredScores AS ( SELECT * FROM MatchScores WHERE season = :season ) "
                params["season"] = season
                source_table = "FilteredScores"
            else:
                source_table = "MatchScores"
                
            query += f"""
            , RankedScores AS (
                SELECT 
                    team_id,
                    team,
                    opposition,
                    score,
                    season,
                    ROW_NUMBER() OVER(PARTITION BY team ORDER BY score ASC) as rn
                FROM {source_table}
            )
            SELECT team_id, team, opposition, score, season
            FROM RankedScores
            WHERE rn = 1
            ORDER BY score ASC
            LIMIT :limit
            """
            params["limit"] = limit
            
            from sqlalchemy import text
            with self.db.connection() as conn:
                df = pd.read_sql(text(query), conn, params=params)
            return df.to_dict(orient="records")
        return _get_cached(f"lowest_scores_{limit}_{season}", compute)

    def get_venue_statistics(self):
        def compute():
            results = self.db.query(
                Venue.name,
                func.count(Match.id).label("matches_played")
            ).join(Match, Match.venue_id == Venue.id)\
            .group_by(Venue.id).order_by(desc("matches_played")).all()
            return [{"venue": r[0], "matches": r[1]} for r in results]
        return _get_cached("venue_statistics", compute)

    def get_powerplay_analysis(self, season: str = None):
        def compute():
            # Average runs and wickets in overs 0-5 (powerplay)
            query = """
            SELECT t.id as team_id, t.name as team, AVG(runs) as avg_powerplay_runs, AVG(wickets) as avg_powerplay_wickets
            FROM (
                SELECT d.match_id, d.batting_team_id, SUM(d.total_runs) as runs, SUM(CASE WHEN d.is_wicket = true THEN 1 ELSE 0 END) as wickets
                FROM deliveries d
                JOIN matches m ON d.match_id = m.id
                WHERE d.over < 6
            """
            
            params = {}
            if season and season.lower() not in ['all', 'none', 'null']:
                query += " AND m.season = :season "
                params["season"] = season
                
            query += """
                GROUP BY d.match_id, d.batting_team_id
            ) AS pp
            JOIN teams t ON pp.batting_team_id = t.id
            GROUP BY t.id, t.name
            ORDER BY avg_powerplay_runs DESC
            """
            from sqlalchemy import text
            with self.db.connection() as conn:
                df = pd.read_sql(text(query), conn, params=params)
            return df.to_dict(orient="records")
        return _get_cached(f"powerplay_analysis_{season}", compute)

    def get_death_overs_analysis(self, season: str = None):
        def compute():
            # Average runs and wickets in overs 16-19 (death overs)
            query = """
            SELECT t.id as team_id, t.name as team, AVG(runs) as avg_death_overs_runs, AVG(wickets) as avg_death_overs_wickets
            FROM (
                SELECT d.match_id, d.batting_team_id, SUM(d.total_runs) as runs, SUM(CASE WHEN d.is_wicket = true THEN 1 ELSE 0 END) as wickets
                FROM deliveries d
                JOIN matches m ON d.match_id = m.id
                WHERE d.over >= 16
            """
            
            params = {}
            if season and season.lower() not in ['all', 'none', 'null']:
                query += " AND m.season = :season "
                params["season"] = season
                
            query += """
                GROUP BY d.match_id, d.batting_team_id
            ) AS ds
            JOIN teams t ON ds.batting_team_id = t.id
            GROUP BY t.id, t.name
            ORDER BY avg_death_overs_runs DESC
            """
            from sqlalchemy import text
            with self.db.connection() as conn:
                df = pd.read_sql(text(query), conn, params=params)
            return df.to_dict(orient="records")
        return _get_cached(f"death_overs_analysis_{season}", compute)

    def get_run_rate_analysis(self, season: str = None):
        def compute():
            # Overall run rate per team
            query = """
            SELECT t.id as team_id, t.name as team, 
                   SUM(d.total_runs) * 6.0 / COUNT(d.id) as run_rate
            FROM deliveries d
            JOIN teams t ON d.batting_team_id = t.id
            JOIN matches m ON d.match_id = m.id
            """
            
            params = {}
            if season and season.lower() not in ['all', 'none', 'null']:
                query += " WHERE m.season = :season "
                params["season"] = season
                
            query += """
            GROUP BY t.id, t.name
            ORDER BY run_rate DESC
            """
            from sqlalchemy import text
            with self.db.connection() as conn:
                df = pd.read_sql(text(query), conn, params=params)
            return df.to_dict(orient="records")
        return _get_cached(f"run_rate_analysis_{season}", compute)

    def get_winning_by_runs(self):
        def compute():
            results = self.db.query(
                Team.name, func.avg(Match.win_by_runs).label("avg_win_margin_runs")
            ).join(Match, Match.winner_id == Team.id)\
            .filter(Match.win_by_runs > 0)\
            .group_by(Team.id).order_by(desc("avg_win_margin_runs")).all()
            return [{"team": r[0], "avg_margin": round(r[1], 2)} for r in results]
        return _get_cached("winning_by_runs", compute)

    def get_winning_by_wickets(self):
        def compute():
            results = self.db.query(
                Team.name, func.avg(Match.win_by_wickets).label("avg_win_margin_wickets")
            ).join(Match, Match.winner_id == Team.id)\
            .filter(Match.win_by_wickets > 0)\
            .group_by(Team.id).order_by(desc("avg_win_margin_wickets")).all()
            return [{"team": r[0], "avg_margin": round(r[1], 2)} for r in results]
        return _get_cached("winning_by_wickets", compute)

    def get_home_vs_away(self):
        def compute():
            # Requires mapping venue cities to team names. 
            # For simplicity, we approximate "Home" if venue city string is found in Team name.
            query = """
            SELECT t.name as team,
                   SUM(CASE WHEN strpos(LOWER(t.name), LOWER(v.city)) > 0 THEN 1 ELSE 0 END) as home_wins,
                   SUM(CASE WHEN strpos(LOWER(t.name), LOWER(v.city)) = 0 THEN 1 ELSE 0 END) as away_wins
            FROM matches m
            JOIN teams t ON m.winner_id = t.id
            JOIN venues v ON m.venue_id = v.id
            WHERE v.city IS NOT NULL
            GROUP BY t.id, t.name
            """
            from sqlalchemy import text
            with self.db.connection() as conn:
                df = pd.read_sql(text(query), conn)
            return df.to_dict(orient="records")
        return _get_cached("home_vs_away", compute)

    def get_season_champions(self):
        def compute():
            # For IPL, the last match of the season by date is the final.
            query = """
            SELECT m.season, t.name as champion, t.id as team_id
            FROM matches m
            JOIN teams t ON m.winner_id = t.id
            INNER JOIN (
                SELECT season, MAX(date) as max_date
                FROM matches
                GROUP BY season
            ) as finals ON m.season = finals.season AND m.date = finals.max_date
            ORDER BY m.season DESC
            """
            from sqlalchemy import text
            with self.db.connection() as conn:
                df = pd.read_sql(text(query), conn)
            return df.to_dict(orient="records")
        return _get_cached("season_champions", compute)

    def get_team_analysis(self, team_id: str, season: str = None, venue_id: str = None):
        from sqlalchemy import text
        cache_key = f"team_analysis_{team_id}_{season}_{venue_id}"
        def compute():
            query_str = '''
            SELECT 
                COUNT(m.id) as total_matches,
                SUM(CASE WHEN m.winner_id = :team_id THEN 1 ELSE 0 END) as wins,
                SUM(CASE WHEN m.winner_id != :team_id AND m.winner_id IS NOT NULL THEN 1 ELSE 0 END) as losses,
                SUM(CASE WHEN m.winner_id IS NULL THEN 1 ELSE 0 END) as no_result,
                SUM(CASE WHEN m.team1_id = :team_id THEN 1 ELSE 0 END) as home_matches,
                SUM(CASE WHEN m.team1_id = :team_id AND m.winner_id = :team_id THEN 1 ELSE 0 END) as home_wins,
                SUM(CASE WHEN m.team2_id = :team_id THEN 1 ELSE 0 END) as away_matches,
                SUM(CASE WHEN m.team2_id = :team_id AND m.winner_id = :team_id THEN 1 ELSE 0 END) as away_wins
            FROM matches m
            WHERE (m.team1_id = :team_id OR m.team2_id = :team_id)
            '''
            params = {"team_id": str(team_id).replace("-", "")}
            
            if season and season.lower() not in ['all', 'none', 'null']:
                query_str += " AND m.season = :season"
                params["season"] = season
                
            if venue_id and venue_id.lower() not in ['all', 'none', 'null']:
                query_str += " AND m.venue_id = :venue_id"
                params["venue_id"] = str(venue_id).replace("-", "")
                
            with self.db.connection() as conn:
                stats = pd.read_sql(text(query_str), conn, params=params).iloc[0].to_dict()
                
                trend_query = '''
                SELECT m.season, m.date, SUM(d.total_runs) as runs, 
                       CASE WHEN m.winner_id = :team_id THEN 1 ELSE 0 END as won
                FROM matches m
                JOIN deliveries d ON m.id = d.match_id
                WHERE (m.team1_id = :team_id OR m.team2_id = :team_id) 
                  AND d.batting_team_id = :team_id
                '''
                if season and season.lower() not in ['all', 'none', 'null']:
                    trend_query += " AND m.season = :season"
                if venue_id and venue_id.lower() not in ['all', 'none', 'null']:
                    trend_query += " AND m.venue_id = :venue_id"
                    
                trend_query += " GROUP BY m.id, m.season, m.date, m.winner_id ORDER BY m.date"
                
                trend_df = pd.read_sql(text(trend_query), conn, params=params)
                
            stats['total_matches'] = int(stats['total_matches'] or 0)
            stats['wins'] = int(stats['wins'] or 0)
            stats['losses'] = int(stats['losses'] or 0)
            stats['no_result'] = int(stats['no_result'] or 0)
            stats['home_matches'] = int(stats['home_matches'] or 0)
            stats['home_wins'] = int(stats['home_wins'] or 0)
            stats['away_matches'] = int(stats['away_matches'] or 0)
            stats['away_wins'] = int(stats['away_wins'] or 0)
            
            if not trend_df.empty:
                stats["highest_score"] = int(trend_df["runs"].max())
                stats["average_score"] = float(trend_df["runs"].mean())
                stats["trend"] = trend_df.to_dict(orient="records")
            else:
                stats["highest_score"] = 0
                stats["average_score"] = 0
                stats["trend"] = []
                
            return stats
            
        return _get_cached(cache_key, compute)

    def get_player_analysis(self, player_id: str, season: str = None):
        from sqlalchemy import text
        import pandas as pd
        
        cache_key = f"player_analysis_{player_id}_{season}"
        def compute():
            params = {"player_id": str(player_id).replace("-", "")}
            
            # 1. Batting Stats
            bat_query = '''
            SELECT 
                SUM(d.batter_runs) as total_runs,
                COUNT(CASE WHEN d.is_wides = 0 THEN 1 END) as balls_faced,
                SUM(CASE WHEN d.is_wicket = true AND d.player_dismissed_id = :player_id THEN 1 ELSE 0 END) as dismissals,
                MAX(match_runs) as highest_score
            FROM deliveries d
            JOIN matches m ON d.match_id = m.id
            LEFT JOIN (
                SELECT match_id, batter_id, SUM(batter_runs) as match_runs
                FROM deliveries 
                GROUP BY match_id, batter_id
            ) as mr ON mr.match_id = d.match_id AND mr.batter_id = d.batter_id
            WHERE d.batter_id = :player_id
            '''
            
            if season and season.lower() not in ['all', 'none', 'null']:
                bat_query += " AND m.season = :season"
                params["season"] = season
                
            # 2. Bowling Stats
            bowl_query = '''
            SELECT 
                SUM(CASE WHEN d.is_wicket = true AND d.dismissal_kind NOT IN ('run out', 'retired hurt', 'obstructing the field') THEN 1 ELSE 0 END) as total_wickets,
                SUM(d.total_runs) as runs_conceded,
                COUNT(CASE WHEN d.is_wides = 0 AND d.is_noballs = 0 THEN 1 END) as legal_balls_bowled
            FROM deliveries d
            JOIN matches m ON d.match_id = m.id
            WHERE d.bowler_id = :player_id
            '''
            if season and season.lower() not in ['all', 'none', 'null']:
                bowl_query += " AND m.season = :season"
                
            # 3. Trend Data
            trend_query = '''
            SELECT 
                m.date, m.season, t.name as team_name,
                SUM(d.batter_runs) as runs,
                COUNT(CASE WHEN d.is_wides = 0 THEN 1 END) as balls
            FROM deliveries d
            JOIN matches m ON d.match_id = m.id
            JOIN teams t ON d.batting_team_id = t.id
            WHERE d.batter_id = :player_id
            '''
            if season and season.lower() not in ['all', 'none', 'null']:
                trend_query += " AND m.season = :season"
            trend_query += " GROUP BY m.id, m.date, m.season, t.name ORDER BY m.date"

            # 4. Bowling Trend Data
            bowl_trend_query = """
            SELECT 
                m.date, m.season, t.name as team_name,
                SUM(CASE WHEN d.is_wicket = true AND d.dismissal_kind NOT IN ('run out', 'retired hurt', 'obstructing the field') THEN 1 ELSE 0 END) as wickets,
                SUM(d.total_runs) as runs_conceded,
                COUNT(CASE WHEN d.is_wides = 0 AND d.is_noballs = 0 THEN 1 END) as legal_balls
            FROM deliveries d
            JOIN matches m ON d.match_id = m.id
            JOIN teams t ON d.bowling_team_id = t.id
            WHERE d.bowler_id = :player_id
            """
            if season and season.lower() not in ['all', 'none', 'null']:
                bowl_trend_query += " AND m.season = :season"
            bowl_trend_query += " GROUP BY m.id, m.date, m.season, t.name ORDER BY m.date"

            with self.db.connection() as conn:
                bat_df = pd.read_sql(text(bat_query), conn, params=params)
                bowl_df = pd.read_sql(text(bowl_query), conn, params=params)
                trend_df = pd.read_sql(text(trend_query), conn, params=params)
                bowl_trend_df = pd.read_sql(text(bowl_trend_query), conn, params=params)
                
            bat_stats = bat_df.iloc[0].to_dict() if not bat_df.empty else {}
            bowl_stats = bowl_df.iloc[0].to_dict() if not bowl_df.empty else {}
            
            runs = int(bat_stats.get('total_runs') or 0)
            balls = int(bat_stats.get('balls_faced') or 0)
            dismissals = int(bat_stats.get('dismissals') or 0)
            highest = int(bat_stats.get('highest_score') or 0)
            
            wickets = int(bowl_stats.get('total_wickets') or 0)
            runs_conc = int(bowl_stats.get('runs_conceded') or 0)
            legal_balls = int(bowl_stats.get('legal_balls_bowled') or 0)
            
            # Calculations
            avg = round(runs / dismissals, 2) if dismissals > 0 else (runs if runs > 0 else 0)
            sr = round((runs / balls) * 100, 2) if balls > 0 else 0
            
            overs = legal_balls / 6.0
            eco = round(runs_conc / overs, 2) if overs > 0 else 0
            
            # Process trend for chart (Runs and SR per match)
            trend_records = []
            for _, row in trend_df.iterrows():
                tr_runs = int(row['runs'] or 0)
                tr_balls = int(row['balls'] or 0)
                tr_sr = round((tr_runs / tr_balls) * 100, 2) if tr_balls > 0 else 0
                trend_records.append({
                    'date': str(row['date']),
                    'season': row['season'],
                    'team': row.get('team_name', ''),
                    'runs': tr_runs,
                    'balls': tr_balls,
                    'strike_rate': tr_sr
                })

            bowling_trend_records = []
            for _, row in bowl_trend_df.iterrows():
                tr_wickets = int(row['wickets'] or 0)
                tr_runs_conc = int(row['runs_conceded'] or 0)
                tr_legal_balls = int(row['legal_balls'] or 0)
                tr_overs = tr_legal_balls / 6.0
                tr_eco = round(tr_runs_conc / tr_overs, 2) if tr_overs > 0 else 0
                
                bowling_trend_records.append({
                    'date': str(row['date']),
                    'season': row['season'],
                    'team': row.get('team_name', ''),
                    'wickets': tr_wickets,
                    'runs_conceded': tr_runs_conc,
                    'legal_balls': tr_legal_balls,
                    'economy': tr_eco
                })

            return {
                'runs': runs,
                'highest_score': highest,
                'average': avg,
                'strike_rate': sr,
                'wickets': wickets,
                'economy': eco,
                'trend': trend_records,
                'bowling_trend': bowling_trend_records
            }
            
        return _get_cached(cache_key, compute)

    def get_venue_analysis(self, venue_id: str, season: str = None):
        from sqlalchemy import text
        import pandas as pd
        
        cache_key = f'venue_analysis_{venue_id}_{season}'
        def compute():
            params = {'venue_id': str(venue_id).replace('-', '')}
            
            # 1. Basic Stats
            basic_query = '''
            SELECT 
                COUNT(*) as total_matches,
                SUM(CASE WHEN win_by_runs > 0 THEN 1 ELSE 0 END) as bat_first_wins,
                SUM(CASE WHEN win_by_wickets > 0 THEN 1 ELSE 0 END) as chasing_wins
            FROM matches
            WHERE venue_id = :venue_id
            '''
            
            # 2. Inning 1 Scoring Stats
            score_query = '''
            SELECT 
                AVG(total) as avg_score,
                MAX(total) as highest_score,
                MIN(total) as lowest_score
            FROM (
                SELECT d.match_id, SUM(d.total_runs) as total
                FROM deliveries d
                JOIN matches m ON d.match_id = m.id
                WHERE m.venue_id = :venue_id AND d.inning = 1
            '''
            
            # 3. Trend Data
            trend_query = '''
            SELECT 
                m.season, 
                AVG(total) as avg_score
            FROM (
                SELECT match_id, SUM(total_runs) as total
                FROM deliveries 
                WHERE inning = 1
                GROUP BY match_id
            ) as s
            JOIN matches m ON s.match_id = m.id
            WHERE m.venue_id = :venue_id
            '''
            
            if season and season.lower() not in ['all', 'none', 'null']:
                basic_query += " AND season = :season"
                score_query += " AND m.season = :season"
                params["season"] = season
                
            score_query += " GROUP BY d.match_id ) as innings"
            trend_query += " GROUP BY m.season ORDER BY m.season"

            with self.db.connection() as conn:
                basic_df = pd.read_sql(text(basic_query), conn, params=params)
                score_df = pd.read_sql(text(score_query), conn, params=params)
                trend_df = pd.read_sql(text(trend_query), conn, params=params)
                
            basic_stats = basic_df.iloc[0].to_dict() if not basic_df.empty else {}
            score_stats = score_df.iloc[0].to_dict() if not score_df.empty else {}
            
            matches = int(basic_stats.get('total_matches') or 0)
            bat_first_wins = int(basic_stats.get('bat_first_wins') or 0)
            chasing_wins = int(basic_stats.get('chasing_wins') or 0)
            
            avg_score = int(score_stats.get('avg_score') or 0)
            highest = int(score_stats.get('highest_score') or 0)
            lowest = int(score_stats.get('lowest_score') or 0)
            
            trend_records = []
            for _, row in trend_df.iterrows():
                trend_records.append({
                    "season": str(row['season']),
                    "average_score": int(row['avg_score'] or 0)
                })

            return {
                "total_matches": matches,
                "bat_first_wins": bat_first_wins,
                "chasing_wins": chasing_wins,
                "average_score": avg_score,
                "highest_score": highest,
                "lowest_score": lowest,
                "trend": trend_records
            }
            
        return _get_cached(cache_key, compute)
