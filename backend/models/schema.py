import uuid
import datetime
from sqlalchemy import Column, String, Date, DateTime, ForeignKey, Boolean, Integer, Float, Uuid
from sqlalchemy.orm import relationship
from database.config import Base

class Team(Base):
    __tablename__ = "teams"
    id = Column(Uuid, primary_key=True, default=uuid.uuid4, index=True)
    name = Column(String, unique=True, index=True, nullable=False)

class Venue(Base):
    __tablename__ = "venues"
    id = Column(Uuid, primary_key=True, default=uuid.uuid4, index=True)
    name = Column(String, unique=True, index=True, nullable=False)
    city = Column(String, nullable=True)

class Player(Base):
    __tablename__ = "players"
    id = Column(Uuid, primary_key=True, default=uuid.uuid4, index=True)
    name = Column(String, unique=True, index=True, nullable=False)
    registry_id = Column(String, unique=True, nullable=True)

class Match(Base):
    __tablename__ = "matches"
    id = Column(Uuid, primary_key=True, default=uuid.uuid4, index=True)
    cricsheet_id = Column(String, unique=True, index=True, nullable=False)
    season = Column(String, index=True)
    date = Column(Date, index=True)
    match_type = Column(String)
    
    venue_id = Column(Uuid, ForeignKey("venues.id"))
    team1_id = Column(Uuid, ForeignKey("teams.id"))
    team2_id = Column(Uuid, ForeignKey("teams.id"))
    toss_winner_id = Column(Uuid, ForeignKey("teams.id"))
    toss_decision = Column(String)
    
    winner_id = Column(Uuid, ForeignKey("teams.id"), nullable=True)
    win_by_runs = Column(Integer, nullable=True)
    win_by_wickets = Column(Integer, nullable=True)
    player_of_match_id = Column(Uuid, ForeignKey("players.id"), nullable=True)
    dls_applied = Column(Boolean, default=False)

    # Relationships
    venue = relationship("Venue")
    team1 = relationship("Team", foreign_keys=[team1_id])
    team2 = relationship("Team", foreign_keys=[team2_id])
    toss_winner = relationship("Team", foreign_keys=[toss_winner_id])
    winner = relationship("Team", foreign_keys=[winner_id])
    player_of_match = relationship("Player")
    deliveries = relationship("Delivery", back_populates="match", cascade="all, delete-orphan")

class Delivery(Base):
    __tablename__ = "deliveries"
    id = Column(Uuid, primary_key=True, default=uuid.uuid4, index=True)
    match_id = Column(Uuid, ForeignKey("matches.id"), nullable=False, index=True)
    inning = Column(Integer, nullable=False)
    batting_team_id = Column(Uuid, ForeignKey("teams.id"))
    bowling_team_id = Column(Uuid, ForeignKey("teams.id"))
    over = Column(Integer, nullable=False, index=True)
    ball = Column(Integer, nullable=False)
    
    batter_id = Column(Uuid, ForeignKey("players.id"), nullable=False, index=True)
    bowler_id = Column(Uuid, ForeignKey("players.id"), nullable=False, index=True)
    non_striker_id = Column(Uuid, ForeignKey("players.id"), nullable=False)
    
    batter_runs = Column(Integer, default=0)
    extra_runs = Column(Integer, default=0)
    total_runs = Column(Integer, default=0)
    
    is_wides = Column(Integer, default=0)
    is_noballs = Column(Integer, default=0)
    is_byes = Column(Integer, default=0)
    is_legbyes = Column(Integer, default=0)
    is_penalty = Column(Integer, default=0)

    is_wicket = Column(Boolean, default=False)
    player_dismissed_id = Column(Uuid, ForeignKey("players.id"), nullable=True)
    dismissal_kind = Column(String, nullable=True)
    fielder_id = Column(Uuid, ForeignKey("players.id"), nullable=True)

    match = relationship("Match", back_populates="deliveries")

class ProcessedFile(Base):
    __tablename__ = "processed_files"
    id = Column(Uuid, primary_key=True, default=uuid.uuid4, index=True)
    filename = Column(String, unique=True, index=True, nullable=False)
    processed_at = Column(String, default=lambda: datetime.datetime.now().isoformat())

# ----------------- NEW STATISTICAL TABLES -----------------

class SeasonStats(Base):
    __tablename__ = "season_stats"
    id = Column(Uuid, primary_key=True, default=uuid.uuid4, index=True)
    player_id = Column(Uuid, ForeignKey("players.id"), nullable=False, index=True)
    season = Column(String, nullable=False, index=True)
    matches_played = Column(Integer, default=0)
    runs_scored = Column(Integer, default=0)
    wickets_taken = Column(Integer, default=0)
    highest_score = Column(Integer, default=0)
    best_bowling_wickets = Column(Integer, default=0)
    best_bowling_runs = Column(Integer, default=0)

class BattingStats(Base):
    __tablename__ = "batting_stats"
    id = Column(Uuid, primary_key=True, default=uuid.uuid4, index=True)
    player_id = Column(Uuid, ForeignKey("players.id"), nullable=False, index=True)
    match_id = Column(Uuid, ForeignKey("matches.id"), nullable=False, index=True)
    runs = Column(Integer, default=0)
    balls_faced = Column(Integer, default=0)
    fours = Column(Integer, default=0)
    sixes = Column(Integer, default=0)
    strike_rate = Column(Float, default=0.0)

class BowlingStats(Base):
    __tablename__ = "bowling_stats"
    id = Column(Uuid, primary_key=True, default=uuid.uuid4, index=True)
    player_id = Column(Uuid, ForeignKey("players.id"), nullable=False, index=True)
    match_id = Column(Uuid, ForeignKey("matches.id"), nullable=False, index=True)
    overs = Column(Float, default=0.0)
    maidens = Column(Integer, default=0)
    runs_conceded = Column(Integer, default=0)
    wickets = Column(Integer, default=0)
    economy = Column(Float, default=0.0)
    extras_bowled = Column(Integer, default=0)

class FieldingStats(Base):
    __tablename__ = "fielding_stats"
    id = Column(Uuid, primary_key=True, default=uuid.uuid4, index=True)
    player_id = Column(Uuid, ForeignKey("players.id"), nullable=False, index=True)
    match_id = Column(Uuid, ForeignKey("matches.id"), nullable=False, index=True)
    catches = Column(Integer, default=0)
    run_outs = Column(Integer, default=0)
    stumpings = Column(Integer, default=0)

class PowerplayStats(Base):
    __tablename__ = "powerplay_stats"
    id = Column(Uuid, primary_key=True, default=uuid.uuid4, index=True)
    match_id = Column(Uuid, ForeignKey("matches.id"), nullable=False, index=True)
    team_id = Column(Uuid, ForeignKey("teams.id"), nullable=False)
    inning = Column(Integer, nullable=False)
    runs_scored = Column(Integer, default=0)
    wickets_lost = Column(Integer, default=0)

class DeathOverStats(Base):
    __tablename__ = "death_over_stats"
    id = Column(Uuid, primary_key=True, default=uuid.uuid4, index=True)
    match_id = Column(Uuid, ForeignKey("matches.id"), nullable=False, index=True)
    team_id = Column(Uuid, ForeignKey("teams.id"), nullable=False)
    inning = Column(Integer, nullable=False)
    runs_scored = Column(Integer, default=0)
    wickets_lost = Column(Integer, default=0)

class User(Base):
    __tablename__ = "users"
    id = Column(Uuid, primary_key=True, default=uuid.uuid4, index=True)
    full_name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    role = Column(String, default='user') # 'user' or 'admin'
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    last_login = Column(DateTime, nullable=True)
    login_count = Column(Integer, default=0)
    last_ip = Column(String, nullable=True)
    user_agent = Column(String, nullable=True)
    is_blocked = Column(Boolean, default=False)

class LoginHistory(Base):
    __tablename__ = "login_history"
    id = Column(Uuid, primary_key=True, default=uuid.uuid4, index=True)
    user_id = Column(Uuid, ForeignKey("users.id"), nullable=False, index=True)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    ip_address = Column(String, nullable=True)
    user_agent = Column(String, nullable=True)
    device = Column(String, nullable=True)
    login_method = Column(String, nullable=False) # 'local' or 'google'
    success = Column(Boolean, default=True)
    
    user = relationship("User", backref="login_history")
