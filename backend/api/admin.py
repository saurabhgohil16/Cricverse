from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from datetime import datetime, date
import uuid

from database.config import get_db
from models.schema import User, LoginHistory
from utils.auth_utils import get_current_admin

router = APIRouter(prefix="/api/admin", tags=["Admin"])

@router.get("/stats")
def get_stats(db: Session = Depends(get_db), current_admin: User = Depends(get_current_admin)):
    total_users = db.query(User).count()
    
    today = date.today()
    users_logged_in_today = db.query(User).filter(func.date(User.last_login) == today).count()
    
    total_logins = db.query(func.sum(User.login_count)).scalar() or 0

    return {
        "total_users": total_users,
        "users_logged_in_today": users_logged_in_today,
        "total_logins": total_logins
    }

@router.get("/users")
def get_users(
    search: str = "", 
    sort_by: str = Query("last_login", regex="^(last_login|created_at|login_count)$"),
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    db: Session = Depends(get_db), 
    current_admin: User = Depends(get_current_admin)
):
    query = db.query(User)
    
    if search:
        query = query.filter((User.full_name.ilike(f"%{search}%")) | (User.email.ilike(f"%{search}%")))
    
    if sort_by == "last_login":
        query = query.order_by(desc(User.last_login))
    elif sort_by == "created_at":
        query = query.order_by(desc(User.created_at))
    elif sort_by == "login_count":
        query = query.order_by(desc(User.login_count))
        
    total = query.count()
    users = query.offset((page - 1) * limit).limit(limit).all()
    
    return {
        "total": total,
        "page": page,
        "limit": limit,
        "users": [{
            "id": str(u.id),
            "full_name": u.full_name,
            "email": u.email,
            "role": u.role,
            "created_at": u.created_at.isoformat() if u.created_at else None,
            "last_login": u.last_login.isoformat() if u.last_login else None,
            "login_count": u.login_count,
            "is_blocked": u.is_blocked
        } for u in users]
    }

@router.post("/users/{user_id}/block")
def toggle_block_user(user_id: str, db: Session = Depends(get_db), current_admin: User = Depends(get_current_admin)):
    try:
        uid = uuid.UUID(user_id)
    except:
        raise HTTPException(status_code=400, detail="Invalid user ID")
    
    user = db.query(User).filter(User.id == uid).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.id == current_admin.id:
        raise HTTPException(status_code=400, detail="Cannot block yourself")
        
    user.is_blocked = not user.is_blocked
    db.commit()
    return {"message": f"User {'blocked' if user.is_blocked else 'unblocked'} successfully", "is_blocked": user.is_blocked}

@router.delete("/users/{user_id}")
def delete_user(user_id: str, db: Session = Depends(get_db), current_admin: User = Depends(get_current_admin)):
    try:
        uid = uuid.UUID(user_id)
    except:
        raise HTTPException(status_code=400, detail="Invalid user ID")
        
    user = db.query(User).filter(User.id == uid).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.id == current_admin.id:
        raise HTTPException(status_code=400, detail="Cannot delete yourself")
        
    db.delete(user)
    db.commit()
    return {"message": "User deleted successfully"}
