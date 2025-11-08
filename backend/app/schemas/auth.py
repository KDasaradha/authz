from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime

# User schemas
class UserBase(BaseModel):
    email: EmailStr
    username: Optional[str] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    avatar_url: Optional[str] = None

class UserCreate(UserBase):
    password: str

class UserUpdate(BaseModel):
    username: Optional[str] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    avatar_url: Optional[str] = None
    is_active: Optional[bool] = None

class UserResponse(UserBase):
    id: str
    is_active: bool
    is_verified: bool
    created_at: datetime
    updated_at: Optional[datetime]
    
    class Config:
        from_attributes = True

# Auth schemas
class LoginRequest(BaseModel):
    email: EmailStr
    password: str
    auth_method: str = "password"

class LoginResponse(BaseModel):
    message: str
    token: Optional[str] = None
    user: Optional[UserResponse] = None
    requires_mfa: Optional[bool] = False
    challenge: Optional[dict] = None

class RegisterRequest(UserCreate):
    pass

class RegisterResponse(BaseModel):
    message: str
    user: UserResponse

# Token schemas
class TokenData(BaseModel):
    user_id: Optional[str] = None
    email: Optional[str] = None
    roles: Optional[List[str]] = None

# MFA schemas
class MfaSetupRequest(BaseModel):
    method: str  # 'totp', 'sms', 'email'
    phone: Optional[str] = None
    email: Optional[str] = None

class MfaVerifyRequest(BaseModel):
    method: str
    code: str
    challenge_id: Optional[str] = None

class MfaResponse(BaseModel):
    message: str
    qr_code: Optional[str] = None
    backup_codes: Optional[List[str]] = None
    is_enabled: bool

# Permission schemas
class PermissionResponse(BaseModel):
    id: str
    name: str
    resource: str
    action: str
    description: Optional[str]
    
    class Config:
        from_attributes = True

# Role schemas
class RoleBase(BaseModel):
    name: str
    description: Optional[str] = None

class RoleCreate(RoleBase):
    pass

class RoleResponse(RoleBase):
    id: str
    is_system_role: bool
    created_at: datetime
    updated_at: Optional[datetime]
    
    class Config:
        from_attributes = True

# User permissions response
class UserPermissionsResponse(BaseModel):
    user: UserResponse
    roles: List[RoleResponse]
    permissions: List[PermissionResponse]

# Authorization check
class AuthCheckRequest(BaseModel):
    resource: str
    action: str
    resource_id: Optional[str] = None

class AuthCheckResponse(BaseModel):
    authorized: bool
    user: dict
    resource: str
    action: str
    resource_id: Optional[str]
    has_permission: bool
    has_resource_access: bool