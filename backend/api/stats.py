from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from database.config import get_db
from services.statistics import StatisticsService

router = APIRouter(prefix="/api/stats", tags=["Statistics"])

def get_stats_service(db: Session = Depends(get_db)) -> StatisticsService:
    return StatisticsService(db)

@router.get("/teams/successful")
def most_successful_teams(season: str = None, service: StatisticsService = Depends(get_stats_service)):
    return service.get_most_successful_teams(season)

@router.get("/players/top-scorers")
def top_run_scorers(limit: int = 10, season: str = None, service: StatisticsService = Depends(get_stats_service)):
    return service.get_top_run_scorers(limit, season)

@router.get("/players/top-wicket-takers")
def top_wicket_takers(limit: int = 10, season: str = None, service: StatisticsService = Depends(get_stats_service)):
    return service.get_top_wicket_takers(limit, season)

@router.get("/players/most-sixes")
def most_sixes(season: str = None, service: StatisticsService = Depends(get_stats_service)):
    return service.get_most_sixes(season)

@router.get("/players/most-dot-balls")
def most_dot_balls(season: str = None, service: StatisticsService = Depends(get_stats_service)):
    return service.get_most_dot_balls(season)

@router.get("/players/most-fours")
def most_fours(season: str = None, service: StatisticsService = Depends(get_stats_service)):
    return service.get_most_fours(season)

@router.get("/players/lowest-economy")
def lowest_economy(season: str = None, service: StatisticsService = Depends(get_stats_service)):
    return service.get_lowest_economy(season)

@router.get("/players/orange-cap")
def orange_cap(season: str = None, service: StatisticsService = Depends(get_stats_service)):
    return service.get_orange_cap_winners(season)

@router.get("/players/purple-cap")
def purple_cap(season: str = None, service: StatisticsService = Depends(get_stats_service)):
    return service.get_purple_cap_winners(season)

@router.get("/teams/highest-scores")
def highest_scores(limit: int = 10, season: str = None, service: StatisticsService = Depends(get_stats_service)):
    return service.get_highest_scores(limit, season)

@router.get("/teams/lowest-scores")
def lowest_scores(limit: int = 10, season: str = None, service: StatisticsService = Depends(get_stats_service)):
    return service.get_lowest_scores(limit, season)

@router.get("/venues/statistics")
def venue_statistics(service: StatisticsService = Depends(get_stats_service)):
    return service.get_venue_statistics()

@router.get("/analysis/powerplay")
def powerplay_analysis(season: str = None, service: StatisticsService = Depends(get_stats_service)):
    return service.get_powerplay_analysis(season)

@router.get("/analysis/death-overs")
def death_overs_analysis(season: str = None, service: StatisticsService = Depends(get_stats_service)):
    return service.get_death_overs_analysis(season)

@router.get("/analysis/run-rate")
def run_rate_analysis(season: str = None, service: StatisticsService = Depends(get_stats_service)):
    return service.get_run_rate_analysis(season)

@router.get("/teams/winning-by-runs")
def winning_by_runs(service: StatisticsService = Depends(get_stats_service)):
    return service.get_winning_by_runs()

@router.get("/teams/winning-by-wickets")
def winning_by_wickets(service: StatisticsService = Depends(get_stats_service)):
    return service.get_winning_by_wickets()

@router.get("/teams/home-vs-away")
def home_vs_away(service: StatisticsService = Depends(get_stats_service)):
    return service.get_home_vs_away()

@router.get("/seasons/champions")
def season_champions(service: StatisticsService = Depends(get_stats_service)):
    return service.get_season_champions()
