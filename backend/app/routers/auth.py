from typing import Optional

from fastapi import APIRouter, Depends, Header, HTTPException, status

from app.models.auth import AuthResponse, LoginRequest, SignupRequest, UserPublic
from app.services.auth_service import (
    extract_bearer_token,
    get_current_user,
    login_user,
    logout_token,
    signup_user,
)

router = APIRouter(prefix="/api/auth", tags=["Auth"])


@router.post("/signup", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def signup(payload: SignupRequest) -> AuthResponse:
    """Register a new user account and start a session."""
    try:
        token, user = signup_user(
            full_name=payload.full_name,
            email=payload.email,
            password=payload.password,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc
    return AuthResponse(token=token, user=user)


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest) -> AuthResponse:
    """Authenticate a user and return a session token."""
    try:
        token, user = login_user(
            email=payload.email,
            password=payload.password,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(exc),
        ) from exc
    return AuthResponse(token=token, user=user)


@router.get("/me", response_model=UserPublic)
def me(current_user: UserPublic = Depends(get_current_user)) -> UserPublic:
    """Return the currently authenticated user's profile."""
    return current_user


@router.post("/logout")
def logout(authorization: Optional[str] = Header(default=None)) -> dict[str, str]:
    """Revoke the active session token."""
    token = extract_bearer_token(authorization)
    if token:
        logout_token(token)
    return {"message": "Logged out successfully."}
