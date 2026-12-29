from typing import Annotated

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from ..models.user import User
from ..routers.auth import get_current_user

router = APIRouter(prefix="/users", tags=["Users"])

class CurrentUserResponse(BaseModel):
    id: str
    name: str
    email: str
    role: str

@router.get("/me", response_model=CurrentUserResponse)
async def get_current_user_profile(
    current_user: Annotated[User, Depends(get_current_user)],
):
    return {
        "id": str(current_user.id),
        "name": current_user.name,
        "email": current_user.email,
        "role": current_user.role,
    }
