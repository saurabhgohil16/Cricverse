from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import select
from typing import List

from database.config import get_db
from models.schema import Match
from cachetools import TTLCache, cached

router = APIRouter(prefix="/api/seasons", tags=["Seasons"])

# Cache seasons for 1 hour
season_cache = TTLCache(maxsize=1, ttl=3600)

@cached(season_cache)
def _get_seasons_from_db(db: Session):
    # Get distinct seasons
    seasons = db.query(Match.season).distinct().order_by(Match.season.desc()).all()
    return [s[0] for s in seasons if s[0]]

@router.get("", response_model=List[str])
def get_seasons(db: Session = Depends(get_db)):
    return _get_seasons_from_db(db)
