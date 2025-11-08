from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.core.database import get_db
from app.models.user import Role, RolePermission, Permission, UserRole
from app.schemas.auth import RoleCreate, RoleResponse
from app.api.auth import get_current_user

router = APIRouter()

@router.get("/", response_model=List[RoleResponse])
async def get_roles(
    skip: int = 0,
    limit: int = 100,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    roles = db.query(Role).offset(skip).limit(limit).all()
    return [RoleResponse.from_orm(role) for role in roles]

@router.post("/", response_model=RoleResponse)
async def create_role(
    role_create: RoleCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Check if user has permission to create roles
    # Add permission check here
    
    role = Role(
        name=role_create.name,
        description=role_create.description,
        is_system_role=False
    )
    db.add(role)
    db.commit()
    db.refresh(role)
    
    return RoleResponse.from_orm(role)

@router.get("/{role_id}", response_model=RoleResponse)
async def get_role(
    role_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    role = db.query(Role).filter(Role.id == role_id).first()
    if not role:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Role not found"
        )
    
    return RoleResponse.from_orm(role)