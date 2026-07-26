from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import asc, desc
from typing import Optional
from uuid import UUID

from database.config import get_db
from models.schema import Venue
from schemas.api_schemas import VenueResponse, PaginatedResponse
from api.deps import PaginationParams, get_paginated_response

router = APIRouter(prefix="/api/venues", tags=["Venues"])

@router.get("", response_model=PaginatedResponse[VenueResponse])
def get_venues(
    name: Optional[str] = None,
    sort_by: str = Query("name", description="Field to sort by"),
    sort_order: str = Query("asc", description="Sort order (asc or desc)"),
    params: PaginationParams = Depends(),
    db: Session = Depends(get_db)
):
    query = db.query(Venue)
    if name:
        query = query.filter(Venue.name.ilike(f"%{name}%"))
        
    if not hasattr(Venue, sort_by):
        sort_by = "name"
        
    if sort_order.lower() == "desc":
        query = query.order_by(desc(getattr(Venue, sort_by)))
    else:
        query = query.order_by(asc(getattr(Venue, sort_by)))
        
    total = query.count()
    items = query.offset(params.skip).limit(params.size).all()
    
    return get_paginated_response(items, total, params)


@router.get("/{venue_id}", response_model=VenueResponse)
def get_venue(venue_id: UUID, db: Session = Depends(get_db)):
    from fastapi import HTTPException
    venue = db.query(Venue).filter(Venue.id == venue_id).first()
    if not venue:
        raise HTTPException(status_code=404, detail="Venue not found")
    return venue

@router.get("/{venue_id}/analysis")
def get_venue_analysis(
    venue_id: UUID, 
    season: Optional[str] = Query("All"),
    db: Session = Depends(get_db)
):
    from services.statistics import StatisticsService
    service = StatisticsService(db)
    return service.get_venue_analysis(str(venue_id), season)
