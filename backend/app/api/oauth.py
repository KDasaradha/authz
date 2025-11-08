from fastapi import APIRouter, Depends, HTTPException, status, Request
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import create_access_token
from app.models.user import User, AuthMethod, UserRole, Role, Session, AuditLog
from app.schemas.auth import LoginResponse
from app.api.auth import get_current_user
from app.core.config import settings
from authlib.integrations.starlette_client import OAuth
from starlette.config import Config
import httpx
import uuid

router = APIRouter()

# OAuth setup
config = Config(environ={
    "GOOGLE_CLIENT_ID": settings.GOOGLE_CLIENT_ID or "",
    "GOOGLE_CLIENT_SECRET": settings.GOOGLE_CLIENT_SECRET or "",
    "GITHUB_CLIENT_ID": settings.GITHUB_CLIENT_ID or "",
    "GITHUB_CLIENT_SECRET": settings.GITHUB_CLIENT_SECRET or "",
})

oauth = OAuth(config)

# Google OAuth
if settings.GOOGLE_CLIENT_ID and settings.GOOGLE_CLIENT_SECRET:
    oauth.register(
        name='google',
        server_metadata_url='https://accounts.google.com/.well-known/openid-configuration',
        client_id=settings.GOOGLE_CLIENT_ID,
        client_secret=settings.GOOGLE_CLIENT_SECRET,
        client_kwargs={
            'scope': 'openid email profile'
        }
    )

# GitHub OAuth
if settings.GITHUB_CLIENT_ID and settings.GITHUB_CLIENT_SECRET:
    oauth.register(
        name='github',
        client_id=settings.GITHUB_CLIENT_ID,
        client_secret=settings.GITHUB_CLIENT_SECRET,
        authorize_url='https://github.com/login/oauth/authorize',
        access_token_url='https://github.com/login/oauth/access_token',
        client_kwargs={'scope': 'user:email'},
        userinfo_endpoint='https://api.github.com/user'
    )

@router.get("/oauth/{provider}")
async def oauth_login(provider: str, request: Request):
    if provider not in ['google', 'github']:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported OAuth provider"
        )
    
    if not getattr(oauth, provider, None):
        raise HTTPException(
            status_code=status.HTTP_501_NOT_IMPLEMENTED,
            detail=f"{provider} OAuth not configured"
        )
    
    redirect_uri = f"http://localhost:8000/api/auth/oauth/{provider}/callback"
    return await getattr(oauth, provider).authorize_redirect(request, redirect_uri)

@router.get("/oauth/{provider}/callback")
async def oauth_callback(provider: str, request: Request, db: Session = Depends(get_db)):
    if provider not in ['google', 'github']:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported OAuth provider"
        )
    
    try:
        # Get access token
        token = await getattr(oauth, provider).authorize_access_token(request)
        
        # Get user info
        if provider == 'google':
            user_info = token.get('userinfo')
            email = user_info['email']
            first_name = user_info.get('given_name', '')
            last_name = user_info.get('family_name', '')
            avatar_url = user_info.get('picture')
            provider_id = user_info['sub']
            
        elif provider == 'github':
            resp = httpx.get('https://api.github.com/user', headers={
                'Authorization': f'Bearer {token["access_token"]}'
            })
            user_info = resp.json()
            email = user_info['email']
            first_name = user_info.get('name', '').split()[0] if user_info.get('name') else ''
            last_name = user_info.get('name', '').split()[1] if user_info.get('name') and len(user_info.get('name', '').split()) > 1 else ''
            avatar_url = user_info.get('avatar_url')
            provider_id = str(user_info['id'])
        
        # Find or create user
        user = db.query(User).filter(User.email == email).first()
        
        if not user:
            # Create new user
            user = User(
                email=email,
                first_name=first_name,
                last_name=last_name,
                avatar_url=avatar_url,
                is_active=True,
                is_verified=True  # OAuth users are pre-verified
            )
            db.add(user)
            db.commit()
            db.refresh(user)
            
            # Create OAuth auth method
            auth_method = AuthMethod(
                user_id=user.id,
                method_type='oauth',
                provider=provider,
                identifier=provider_id,
                credentials=str(token),  # Store token (encrypt in production)
                is_active=True
            )
            db.add(auth_method)
            
            # Assign default role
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
                details=f'{{"email": "{email}", "method": "oauth", "provider": "{provider}"}}',
                ip_address="127.0.0.1",
                user_agent="FastAPI Client"
            )
            db.add(audit_log)
            
        else:
            # Update existing OAuth auth method or create new one
            auth_method = db.query(AuthMethod).filter(
                AuthMethod.user_id == user.id,
                AuthMethod.method_type == 'oauth',
                AuthMethod.provider == provider
            ).first()
            
            if auth_method:
                auth_method.credentials = str(token)
            else:
                auth_method = AuthMethod(
                    user_id=user.id,
                    method_type='oauth',
                    provider=provider,
                    identifier=provider_id,
                    credentials=str(token),
                    is_active=True
                )
                db.add(auth_method)
        
        # Get user roles
        user_roles = db.query(UserRole).filter(UserRole.user_id == user.id).all()
        roles = [db.query(Role).filter(Role.id == ur.role_id).first().name for ur in user_roles]
        
        # Generate JWT token
        token_data = {
            "user_id": user.id,
            "email": user.email,
            "roles": roles
        }
        
        jwt_token = create_access_token(token_data)
        
        # Create session
        session = Session(
            user_id=user.id,
            token_hash=jwt_token,  # In production, hash this
            expires_at=datetime.utcnow() + timedelta(hours=1),
            ip_address="127.0.0.1",
            user_agent="FastAPI Client"
        )
        db.add(session)
        
        # Log successful login
        audit_log = AuditLog(
            user_id=user.id,
            action="login_success",
            resource_type="authentication",
            details=f'{{"method": "oauth", "provider": "{provider}"}}',
            ip_address="127.0.0.1",
            user_agent="FastAPI Client"
        )
        db.add(audit_log)
        db.commit()
        
        # Redirect to frontend with token
        redirect_url = f"http://localhost:3000/auth/callback?token={jwt_token}&provider={provider}"
        return RedirectResponse(url=redirect_url)
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"OAuth authentication failed: {str(e)}"
        )

@router.post("/oauth/token", response_model=LoginResponse)
async def oauth_token(
    provider: str,
    token: str,
    db: Session = Depends(get_db)
):
    """
    Exchange OAuth token for JWT token
    This is an alternative endpoint for SPA/mobile apps
    """
    # Verify OAuth token with provider and get user info
    # This is a simplified version - in production, verify token properly
    
    # For now, return error if not configured
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="OAuth token exchange not implemented yet"
    )