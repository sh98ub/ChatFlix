from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.models.auth import UserPublic
from app.models.order import CreateOrderRequest, OrderRecord
from app.services.auth_service import get_current_user, get_optional_current_user
from app.services.order_service import create_order, get_orders_for_user

router = APIRouter(prefix="/api/orders", tags=["Orders"])


@router.post("", response_model=OrderRecord, status_code=status.HTTP_201_CREATED)
def place_order(
    payload: CreateOrderRequest,
    current_user: Optional[UserPublic] = Depends(get_optional_current_user),
) -> OrderRecord:
    """Create a demo order using live catalog prices, linked to the signed-in user if authenticated."""
    try:
        return create_order(
            payload=payload,
            user_id=current_user.id if current_user else None,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc


@router.get("", response_model=list[OrderRecord])
def list_my_orders(
    limit: int = Query(default=50, ge=1, le=100),
    current_user: UserPublic = Depends(get_current_user),
) -> list[OrderRecord]:
    """Return recent orders for the currently authenticated user."""
    return get_orders_for_user(user_id=current_user.id, limit=limit)
