"""
Users endpoints
"""
from fastapi import APIRouter, HTTPException, status, Depends
from typing import List
from bson import ObjectId
from datetime import datetime

from app.schemas.user import UserResponse, UserCreate, UserUpdate
from app.core.security import get_current_user, check_admin_role, get_password_hash
from app.core.database import get_users_collection

router = APIRouter()

@router.get("/", response_model=List[UserResponse])
async def get_users(
    skip: int = 0,
    limit: int = 100,
    current_user: dict = Depends(check_admin_role)
):
    """Get all users (Admin only)"""
    users_collection = get_users_collection()
    
    cursor = users_collection.find().skip(skip).limit(limit)
    users = []
    async for user in cursor:
        user["_id"] = str(user["_id"])
        users.append(user)
    
    return users

@router.get("/{user_id}", response_model=UserResponse)
async def get_user(
    user_id: str,
    current_user: dict = Depends(check_admin_role)
):
    """Get user by ID (Admin only)"""
    users_collection = get_users_collection()
    
    try:
        user = await users_collection.find_one({"_id": ObjectId(user_id)})
    except:
        raise HTTPException(status_code=400, detail="Invalid user ID")
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    user["_id"] = str(user["_id"])
    return user

@router.post("/", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def create_user(
    user_data: UserCreate,
    current_user: dict = Depends(check_admin_role)
):
    """Create a new user (Admin only)"""
    users_collection = get_users_collection()
    
    # Check if user already exists
    existing_user = await users_collection.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user document
    user_dict = {
        "email": user_data.email,
        "full_name": user_data.full_name,
        "hashed_password": get_password_hash(user_data.password),
        "role": user_data.role,
        "is_active": True,
        "is_verified": False,
        "avatar_url": None,
        "created_at": datetime.utcnow(),
        "updated_at": None,
        "last_login": None
    }
    
    result = await users_collection.insert_one(user_dict)
    user_dict["_id"] = str(result.inserted_id)
    
    return user_dict

@router.put("/{user_id}", response_model=UserResponse)
async def update_user(
    user_id: str,
    user_data: UserUpdate,
    current_user: dict = Depends(check_admin_role)
):
    """Update user (Admin only)"""
    users_collection = get_users_collection()
    
    try:
        obj_id = ObjectId(user_id)
    except:
        raise HTTPException(status_code=400, detail="Invalid user ID")
    
    # Build update document
    update_data = {k: v for k, v in user_data.dict(exclude_unset=True).items()}
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")
    
    update_data["updated_at"] = datetime.utcnow()
    
    result = await users_collection.update_one(
        {"_id": obj_id},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    
    user = await users_collection.find_one({"_id": obj_id})
    user["_id"] = str(user["_id"])
    
    return user

@router.delete("/{user_id}")
async def delete_user(
    user_id: str,
    current_user: dict = Depends(check_admin_role)
):
    """Delete user (Admin only)"""
    users_collection = get_users_collection()
    
    try:
        obj_id = ObjectId(user_id)
    except:
        raise HTTPException(status_code=400, detail="Invalid user ID")
    
    result = await users_collection.delete_one({"_id": obj_id})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    
    return {"message": "User deleted successfully"}

@router.get("/stats/summary")
async def get_user_stats(current_user: dict = Depends(check_admin_role)):
    """Get user statistics (Admin only)"""
    users_collection = get_users_collection()
    
    total_users = await users_collection.count_documents({})
    active_users = await users_collection.count_documents({"is_active": True})
    admin_users = await users_collection.count_documents({"role": {"$in": ["admin", "super_admin"]}})
    inactive_users = await users_collection.count_documents({"is_active": False})
    
    return {
        "total_users": total_users,
        "active_users": active_users,
        "admin_users": admin_users,
        "inactive_users": inactive_users
    }
