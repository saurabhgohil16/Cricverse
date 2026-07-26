import sys
sys.path.append('.')
from fastapi import FastAPI, Depends
import uvicorn
from uuid import UUID
from api.matches import get_match_scorecard
from database import get_db

app = FastAPI()

@app.get("/test/{match_id}")
def test(match_id: UUID, db = Depends(get_db)):
    try:
        return get_match_scorecard(match_id, db)
    except Exception as e:
        import traceback
        traceback.print_exc()
        return {"error": str(e)}

if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=8001)
