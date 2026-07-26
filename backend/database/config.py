import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# Use DATABASE_URL from environment variables for production (PostgreSQL)
# Fallback to local SQLite if not provided
SQLALCHEMY_DATABASE_URL = os.environ.get("DATABASE_URL")

if not SQLALCHEMY_DATABASE_URL:
    BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    DATA_DIR = os.path.join(BASE_DIR, "data", "processed")
    
    # Ensure the directory exists
    os.makedirs(DATA_DIR, exist_ok=True)
    
    DB_PATH = os.path.join(DATA_DIR, "ipl.db")
    SQLALCHEMY_DATABASE_URL = f"sqlite:///{DB_PATH}"
else:
    # SQLAlchemy 1.4+ removed support for the 'postgres://' URI scheme
    # Render and Heroku might provide 'postgres://', so we fix it on the fly:
    if SQLALCHEMY_DATABASE_URL.startswith("postgres://"):
        SQLALCHEMY_DATABASE_URL = SQLALCHEMY_DATABASE_URL.replace("postgres://", "postgresql://", 1)

# SQLite-specific connect args
connect_args = {"check_same_thread": False} if SQLALCHEMY_DATABASE_URL.startswith("sqlite") else {}

engine = create_engine(
    SQLALCHEMY_DATABASE_URL, connect_args=connect_args
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
