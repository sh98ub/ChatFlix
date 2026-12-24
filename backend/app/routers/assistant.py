from typing import Optional

from fastapi import APIRouter, Depends

from app.models.assistant import AssistantReply, AssistantRequest
from app.models.auth import UserPublic
from app.services.assistant_service import AssistantService, get_assistant_service
from app.services.auth_service import get_optional_current_user
from app.services.order_service import get_orders_for_user

router = APIRouter(prefix="/api/assistant", tags=["Assistant"])


@router.post("/message", response_model=AssistantReply)
async def send_message(
    request: AssistantRequest,
    current_user: Optional[UserPublic] = Depends(get_optional_current_user),
    assistant_service: AssistantService = Depends(get_assistant_service),
) -> AssistantReply:
    """Handle a customer message with bag and signed-in order context."""
    recent_orders = (
        get_orders_for_user(user_id=current_user.id, limit=5)
        if current_user is not None
        else []
    )
    reply_text = await assistant_service.get_reply(
        message=request.message,
        bag_items=request.bag_items,
        user=current_user,
        recent_orders=recent_orders,
    )
    return AssistantReply(reply=reply_text)
