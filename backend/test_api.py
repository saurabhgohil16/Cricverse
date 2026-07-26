import sys
sys.path.append('.')
import uuid
from api.matches import get_match_scorecard
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from fastapi.encoders import jsonable_encoder

engine = create_engine('sqlite:///data/processed/ipl.db')
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

match_id = uuid.UUID('9182ed95bc1d4f45920681ff32953688')
db = SessionLocal()

try:
    scorecard = get_match_scorecard(match_id, db)
    encoded = jsonable_encoder(scorecard)
    print("Success")
except Exception as e:
    import traceback
    traceback.print_exc()
finally:
    db.close()
