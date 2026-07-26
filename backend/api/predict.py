from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import pickle
import os
import pandas as pd
from ml.model_def import MockIPLModel

router = APIRouter(prefix="/api/predict", tags=["Predict"])

# Define the request schema
class PredictionRequest(BaseModel):
    batting_team: str
    bowling_team: str
    venue: str
    current_score: int
    overs: float
    target: int
    wickets: int

# Define the response schema
class PredictionResponse(BaseModel):
    winning_probability: float
    confidence: float
    winning_team: str
    runs_left: int
    balls_left: int
    crr: float
    rrr: float

# Load the model globally when the module loads
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL_PATH = os.path.join(BASE_DIR, "ml", "model.pkl")

model = None

@router.on_event("startup")
def load_model():
    global model
    if os.path.exists(MODEL_PATH):
        with open(MODEL_PATH, "rb") as f:
            model = pickle.load(f)
    else:
        print(f"Warning: Model not found at {MODEL_PATH}")

@router.post("", response_model=PredictionResponse)
def predict_win(req: PredictionRequest):
    global model
    if model is None:
        # Try loading it again just in case
        if os.path.exists(MODEL_PATH):
            with open(MODEL_PATH, "rb") as f:
                model = pickle.load(f)
        else:
            raise HTTPException(status_code=500, detail="ML Model not available. Please run the training pipeline.")

    # Calculate derived features
    runs_left = req.target - req.current_score
    
    # Calculate balls bowled from overs (e.g., 14.3 overs = 14*6 + 3 = 87 balls)
    completed_overs = int(req.overs)
    balls_in_current_over = int(round((req.overs - completed_overs) * 10))
    balls_bowled = completed_overs * 6 + balls_in_current_over
    
    balls_left = 120 - balls_bowled
    wickets_left = 10 - req.wickets
    
    # Handle division by zero
    crr = (req.current_score * 6) / balls_bowled if balls_bowled > 0 else 0.0
    rrr = (runs_left * 6) / balls_left if balls_left > 0 else 0.0

    # Create input DataFrame (matching the features expected by the model)
    X = pd.DataFrame([{
        'batting_team': req.batting_team,
        'bowling_team': req.bowling_team,
        'city': req.venue,
        'runs_left': runs_left,
        'balls_left': balls_left,
        'wickets_left': wickets_left,
        'target': req.target,
        'crr': crr,
        'rrr': rrr
    }])

    # Predict
    try:
        # Mock model returns [[prob_lose, prob_win]]
        probs = model.predict_proba(X)
        prob_win = float(probs[0][1])
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")

    # Format Output
    if prob_win > 0.5:
        winning_team = req.batting_team
        confidence = prob_win * 100
        winning_probability = prob_win
    else:
        winning_team = req.bowling_team
        confidence = (1 - prob_win) * 100
        winning_probability = prob_win

    return PredictionResponse(
        winning_probability=round(winning_probability, 4),
        confidence=round(confidence, 2),
        winning_team=winning_team,
        runs_left=runs_left,
        balls_left=balls_left,
        crr=round(crr, 2),
        rrr=round(rrr, 2)
    )
