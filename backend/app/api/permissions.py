from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.user import User, UserRole, Role, RolePermission, Permission
from app.schemas.auth import UserPermissionsResponse, AuthCheckRequest, AuthCheckResponse
from app.api.auth import get_current_user

router = APIRouter()

@router.get("/permissions", response_model=UserPermissionsResponse)
async def get_user_permissions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Get user roles with permissions
    user_roles = db.query(UserRole).filter(UserRole.user_id == current_user.id).all()
    
    roles = []
    permissions = []
    
    for user_role in user_roles:
        role = db.query(Role).filter(Role.id == user_role.role_id).first()
        if role:
            roles.append(role)
            
            # Get role permissions
            role_permissions = db.query(RolePermission).filter(
                RolePermission.role_id == role.id
            ).all()
            
            for rp in role_permissions:
                permission = db.query(Permission).filter(Permission.id == rp.permission_id).first()
                if permission and permission not in permissions:
                    permissions.append(permission)
    
    return UserPermissionsResponse(
        user=UserResponse.from_orm(current_user),
        roles=[RoleResponse.from_orm(role) for role in roles],
        permissions=[PermissionResponse.from_orm(perm) for perm in permissions]
    )

@router.post("/check", response_model=AuthCheckResponse)
async def check_authorization(
    request: AuthCheckRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Get user permissions
    user_roles = db.query(UserRole).filter(UserRole.user_id == current_user.id).all()
    
    permissions = []
    for user_role in user_roles:
        role_permissions = db.query(RolePermission).filter(
            RolePermission.role_id == user_role.role_id
        ).all()
        
        for rp in role_permissions:
            permission = db.query(Permission).filter(Permission.id == rp.permission_id).first()
            if permission:
                permissions.append(permission)
    
    # Check if user has the required permission
    has_permission = any(
        p.resource == request.resource and p.action == request.action
        for p in permissions
    )
    
    # Check resource access (simplified)
    has_resource_access = True
    if request.resource_id:
        if request.resource == "user":
            has_resource_access = current_user.id == request.resource_id
    
    is_authorized = has_permission and has_resource_access
    
    # Log authorization check
    from app.models.user import AuditLog
    audit_log = AuditLog(
        user_id=current_user.id,
        action="authorization_check",
        resource_type=request.resource,
        resource_id=request.resource_id,
        details=f'{{"action": "{request.action}", "authorized": {is_authorized}}}',
        ip_address="127.0.0.1",
        user_agent="FastAPI Client"
    )
    db.add(audit_log)
    db.commit()
    
    return AuthCheckResponse(
        authorized=is_authorized,
        user={
            "id": current_user.id,
            "email": current_user.email,
            "roles": [db.query(Role).filter(Role.id == ur.role_id).first().name for ur in user_roles]
        },
        resource=request.resource,
        action=request.action,
        resource_id=request.resource_id,
        has_permission=has_permission,
        has_resource_access=has_resource_access
    )