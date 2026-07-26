from pydantic import BaseModel, ConfigDict
from typing import Generic, TypeVar, List, Optional
from uuid import UUID

T = TypeVar('T')

class PaginatedResponse(BaseModel, Generic[T]):
    items: List[T]
    total: int
    page: int
    size: int
    pages: int

class TeamBase(BaseModel):
    name: str

class TeamSquadPlayer(BaseModel):
    id: UUID
    name: str

class TeamResponse(TeamBase):
    id: UUID
    titles: Optional[int] = 0
    championship_years: Optional[List[str]] = None
    current_squad: Optional[List[TeamSquadPlayer]] = None
    model_config = ConfigDict(from_attributes=True)

class PlayerBase(BaseModel):
    name: str
    registry_id: Optional[str] = None

class PastTeamResponse(BaseModel):
    team: str
    seasons_played: int
    first_season: str
    last_season: str

class PlayerResponse(PlayerBase):
    id: UUID
    team: Optional[str] = None
    runs: Optional[int] = 0
    wickets: Optional[int] = 0
    role: Optional[str] = None
    past_teams: Optional[List[PastTeamResponse]] = None
    model_config = ConfigDict(from_attributes=True)

class VenueBase(BaseModel):
    name: str
    city: Optional[str] = None

class VenueResponse(VenueBase):
    id: UUID
    model_config = ConfigDict(from_attributes=True)

class DashboardResponse(BaseModel):
    total_matches: int
    total_teams: int
    total_players: int
    total_venues: int

class SearchResultItem(BaseModel):
    id: UUID
    name: str
    type: str # 'team', 'player', or 'venue'
    detail: Optional[str] = None # e.g. city for venue, registry_id for player

class SearchResponse(BaseModel):
    results: List[SearchResultItem]
