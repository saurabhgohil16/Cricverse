
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from pydantic import BaseModel, EmailStr
from datetime import datetime, timedelta
import uuid

from database.config import get_db
from models.schema import User, LoginHistory
from utils.auth_utils import create_access_token, get_current_user, ACCESS_TOKEN_EXPIRE_MINUTES

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

class UserLogin(BaseModel):
    full_name: str
    email: EmailStr

class UserUpdate(BaseModel):
    full_name: str

class Token(BaseModel):
    access_token: str
    token_type: str

def log_login(db: Session, user_id: uuid.UUID, success: bool, req: Request):
    ip = req.client.host if req.client else None
    ua = req.headers.get("user-agent", None)
    
    history = LoginHistory(
        user_id=user_id,
        ip_address=ip,
        user_agent=ua,
        login_method="passwordless",
        success=success,
        timestamp=datetime.utcnow()
    )
    db.add(history)
    db.commit()

@router.post("/login", response_model=Token)
def login(user_in: UserLogin, request: Request, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == user_in.email).first()
    
    # If user exists, log them in
    if user:
        if user.is_blocked:
            log_login(db, user.id, False, request)
            raise HTTPException(status_code=403, detail="Account is blocked")
            
        # Ensure the specified email is always admin
        if user.email == "saurabhgohil07@gmail.com" and user.role != "admin":
            user.role = "admin"
            
        user.last_login = datetime.utcnow()
        user.login_count += 1
        user.last_ip = request.client.host if request.client else None
        user.user_agent = request.headers.get("user-agent", None)
        db.commit()
    else:
        # If user does not exist, auto-register
        is_first = db.query(User).count() == 0
        role = "admin" if is_first or user_in.email == "saurabhgohil07@gmail.com" else "user"

        user = User(
            full_name=user_in.full_name,
            email=user_in.email,
            role=role,
            last_login=datetime.utcnow(),
            login_count=1,
            last_ip=request.client.host if request.client else None,
            user_agent=request.headers.get("user-agent", None)
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    log_login(db, user.id, True, request)

    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": str(user.id)}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

@router.get("/me")
def get_me(current_user: User = Depends(get_current_user)):
    return {
        "id": str(current_user.id),
        "full_name": current_user.full_name,
        "email": current_user.email,
        "role": current_user.role
    }

@router.put("/me")
def update_me(user_in: UserUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    current_user.full_name = user_in.full_name
    db.commit()
    db.refresh(current_user)
    return {
        "id": str(current_user.id),
        "full_name": current_user.full_name,
        "email": current_user.email,
        "role": current_user.role
    }
