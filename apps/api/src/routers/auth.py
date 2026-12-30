"""
Auth router — Phase 1 dev bypass.
In Phase 7 this is replaced with Firebase Auth token verification.

Dev bypass: Pass X-Dev-User-Id header to identify the user.
A dev user record is auto-created on first use.
"""

from __future__ import annotations

import uuid
import logging
import time
from typing import Annotated

import httpx
from fastapi import Depends, Header, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import jwt
from jose.exceptions import JOSEError
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import get_db
from ..models.user import User
from ..config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()
bearer_scheme = HTTPBearer(auto_error=False)
firebase_certs_url = "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com"
firebase_certs: dict[str, str] = {}
firebase_certs_expiry = 0.0


def _firebase_certificates() -> dict[str, str]:
    global firebase_certs, firebase_certs_expiry

    if firebase_certs and time.time() < firebase_certs_expiry:
        return firebase_certs

    response = httpx.get(firebase_certs_url, timeout=10)
    response.raise_for_status()
    firebase_certs = response.json()
    cache_control = response.headers.get("cache-control", "")
    max_age = next(
        (
            int(part.split("=", 1)[1])
            for part in cache_control.split(",")
            if part.strip().startswith("max-age=")
        ),
        3600,
    )
    firebase_certs_expiry = time.time() + max_age
    return firebase_certs


def _verify_firebase_token(token: str) -> dict:
    header = jwt.get_unverified_header(token)
    key_id = header.get("kid")
    certificates = _firebase_certificates()
    if not key_id or key_id not in certificates:
        raise JOSEError("Firebase token signing key is missing")

    return jwt.decode(
        token,
        certificates[key_id],
        algorithms=["RS256"],
        audience=settings.firebase_project_id,
        issuer=f"https://securetoken.google.com/{settings.firebase_project_id}",
    )


async def get_current_user(
    x_dev_user_id: Annotated[str | None, Header()] = None,
    authorization: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)] = None,
    db: AsyncSession = Depends(get_db),
) -> User:
    """
    FastAPI dependency: resolve the current user.

    Phase 1 (DEV_AUTH_BYPASS=true):
        Reads X-Dev-User-Id header and auto-creates user if needed.

    Phase 7+:
        Verify Firebase JWT token and look up user by firebase_uid.
    """
    if not settings.dev_auth_bypass:
        if authorization is None or authorization.scheme.lower() != "bearer":
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Authentication required",
            )

        try:
            decoded_token = _verify_firebase_token(authorization.credentials)
        except (JOSEError, httpx.HTTPError, ValueError) as exc:
            logger.warning("Firebase token verification failed: %s", exc)
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired authentication token",
            ) from exc

        email = decoded_token.get("email")
        name = decoded_token.get("name") or email or "CareerCompiler User"
        if not email:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Authenticated account has no email",
            )

        stmt = select(User).where(User.email == email)
        result = await db.execute(stmt)
        user = result.scalar_one_or_none()
        if user is None:
            user = User(email=email, name=name, role="individual")
            db.add(user)
            await db.flush()

        return user

    # Use the header value or fall back to the configured dev user ID
    user_id_str = x_dev_user_id or settings.dev_user_id

    try:
        user_uuid = uuid.UUID(user_id_str)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid X-Dev-User-Id: must be a valid UUID. Got: {user_id_str}",
        )

    # Look up user
    stmt = select(User).where(User.id == user_uuid)
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()

    # Auto-create dev user if not exists
    if user is None:
        logger.info("Auto-creating dev user %s", user_uuid)
        user = User(
            id=user_uuid,
            email=f"dev-{user_uuid}@careercompiler.local",
            name="Dev User",
            role="individual",
        )
        db.add(user)
        await db.flush()

    return user
