from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.stats import router as stats_router
from api.teams import router as teams_router
from api.players import router as players_router
from api.venues import router as venues_router
from api.seasons import router as seasons_router
from api.dashboard import router as dashboard_router
from api.search import router as search_router
from api.matches import router as matches_router
from api.predict import router as predict_router
from api.auth import router as auth_router
from api.admin import router as admin_router
from utils.auth_utils import get_current_user
from fastapi import Depends

app = FastAPI(
    title="IPL Analysis API",
    description="Backend API for IPL Match Analysis",
    version="1.0.0"
)

import os

# Configure CORS for frontend access
frontend_url = os.environ.get("FRONTEND_URL", "*")
origins = [frontend_url] if frontend_url != "*" else ["*"]

if frontend_url != "*" and "localhost" not in frontend_url:
    origins.append("http://localhost:5173") # Always allow local dev

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(auth_router)
app.include_router(admin_router)

# Protect all other routes globally
protected_deps = [Depends(get_current_user)]
app.include_router(stats_router, dependencies=protected_deps)
app.include_router(teams_router, dependencies=protected_deps)
app.include_router(players_router, dependencies=protected_deps)
app.include_router(venues_router, dependencies=protected_deps)
app.include_router(seasons_router, dependencies=protected_deps)
app.include_router(dashboard_router, dependencies=protected_deps)
app.include_router(search_router, dependencies=protected_deps)
app.include_router(matches_router, dependencies=protected_deps)
app.include_router(predict_router, dependencies=protected_deps)

@app.get("/")
def read_root():
    return {"message": "Welcome to IPL Analysis API"}
