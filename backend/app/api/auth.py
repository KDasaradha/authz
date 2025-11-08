from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import verify_password, create_access_token, verify_token
from app.models.user import User, AuthMethod, UserRole, Role, RolePermission, Permission, Session, MfaSettings, AuditLog
from app.schemas.auth import LoginRequest, LoginResponse, RegisterRequest, RegisterResponse, UserResponse
from app.core.config import settings
from datetime import datetime, timedelta
import uuid

router = APIRouter()
security = HTTPBearer()

def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security), db: Session = Depends(get_db)):
    token = credentials.credentials
    payload = verify_token(token)
    if payload is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    user_id = payload.get("user_id")
    if user_id is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    return user

@router.post("/login", response_model=LoginResponse)
async def login(request: LoginRequest, db: Session = Depends(get_db)):
    # Find user by email
    user = db.query(User).filter(User.email == request.email).first()
    
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials"
        )
    
    # Find password auth method
    auth_method = db.query(AuthMethod).filter(
        AuthMethod.user_id == user.id,
        AuthMethod.method_type == "password",
        AuthMethod.is_active == True
    ).first()
    
    if not auth_method:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Password authentication not enabled for this user"
        )
    
    # Verify password
    if not verify_password(request.password, auth_method.credentials):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials"
        )
    
    # Check if MFA is enabled
    mfa_settings = db.query(MfaSettings).filter(
        MfaSettings.user_id == user.id,
        MfaSettings.is_enabled == True
    ).first()
    
    if mfa_settings and request.auth_method != "oauth2":
        return LoginResponse(
            requires_mfa=True,
            message="Please complete MFA verification",
            challenge={
                "method": mfa_settings.method,
                "challenge_id": str(uuid.uuid4()),
                "expires_at": (datetime.utcnow() + timedelta(minutes=5)).isoformat()
            }
        )
    
    # Generate JWT token
    user_roles = db.query(UserRole).filter(UserRole.user_id == user.id).all()
    roles = [db.query(Role).filter(Role.id == ur.role_id).first().name for ur in user_roles]
    
    token_data = {
        "user_id": user.id,
        "email": user.email,
        "roles": roles
    }
    
    token = create_access_token(token_data)
    
    # Create session
    session = Session(
        user_id=user.id,
        token_hash=token,  # In production, hash this
        expires_at=datetime.utcnow() + timedelta(hours=1),
        ip_address="127.0.0.1",  # Get from request
        user_agent="FastAPI Client"  # Get from request
    )
    db.add(session)
    
    # Log successful login
    audit_log = AuditLog(
        user_id=user.id,
        action="login_success",
        resource_type="authentication",
        details=f'{{"method": "{request.auth_method}"}}',
        ip_address="127.0.0.1",
        user_agent="FastAPI Client"
    )
    db.add(audit_log)
    db.commit()
    
    return LoginResponse(
        message="Login successful",
        token=token,
        user=UserResponse.from_orm(user)
    )

@router.post("/register", response_model=RegisterResponse)
async def register(request: RegisterRequest, db: Session = Depends(get_db)):
    # Check if user already exists
    existing_user = db.query(User).filter(User.email == request.email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="User already exists"
        )
    
    # Check if username is taken
    if request.username:
        existing_username = db.query(User).filter(User.username == request.username).first()
        if existing_username:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Username already taken"
            )
    
    # Create user
    user = User(
        email=request.email,
        username=request.username,
        first_name=request.first_name,
        last_name=request.last_name,
        is_active=True,
        is_verified=False
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    
    # Create password auth method
    from app.core.security import get_password_hash
    auth_method = AuthMethod(
        user_id=user.id,
        method_type="password",
        identifier=request.email,
        credentials=get_password_hash(request.password),
        is_active=True
    )
    db.add(auth_method)
    
    # Assign default role (User)
    user_role = db.query(Role).filter(Role.name == "User").first()
    if user_role:
        user_role_assignment = UserRole(
            user_id=user.id,
            role_id=user_role.id
        )
        db.add(user_role_assignment)
    
    # Log registration
    audit_log = AuditLog(
        user_id=user.id,
        action="user_registered",
        resource_type="user",
        resource_id=user.id,
        details=f'{{"email": "{request.email}", "method": "password"}}',
        ip_address="127.0.0.1",
        user_agent="FastAPI Client"
    )
    db.add(audit_log)
    db.commit()
    
    return RegisterResponse(
        message="User registered successfully",
        user=UserResponse.from_orm(user)
    )

@router.post("/logout")
async def logout(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    # Invalidate user sessions
    db.query(Session).filter(Session.user_id == current_user.id).delete()
    
    # Log logout
    audit_log = AuditLog(
        user_id=current_user.id,
        action="logout",
        resource_type="authentication",
        ip_address="127.0.0.1",
        user_agent="FastAPI Client"
    )
    db.add(audit_log)
    db.commit()
    
    return {"message": "Logout successful"}

@router.get("/me", response_model=UserResponse)
async def get_current_user_info(current_user: User = Depends(get_current_user)):
    return UserResponse.from_orm(current_user)