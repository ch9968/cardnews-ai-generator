import os
from dataclasses import dataclass
from typing import Optional

import jwt
from fastapi import Header, HTTPException


@dataclass
class AuthResult:
    user_id: Optional[str]
    auth_method: str  # "jwt" | "api_key"


async def verify_api_key(x_api_key: str = Header(...)):
    """Verify the X-API-Key header matches the server's API_SECRET_KEY."""
    secret = os.environ.get("API_SECRET_KEY")
    if not secret:
        raise HTTPException(status_code=500, detail="API_SECRET_KEY not configured")
    if x_api_key != secret:
        raise HTTPException(status_code=401, detail="Invalid API key")


def verify_supabase_jwt(authorization: str) -> str:
    """
    Verify a Supabase JWT from the Authorization header.
    Returns the user_id (sub claim).
    """
    jwt_secret = os.environ.get("SUPABASE_JWT_SECRET")
    if not jwt_secret:
        raise HTTPException(status_code=500, detail="SUPABASE_JWT_SECRET not configured")

    if not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Invalid Authorization header format")

    token = authorization[len("Bearer "):]

    try:
        payload = jwt.decode(
            token,
            jwt_secret,
            algorithms=["HS256"],
            audience="authenticated",
        )
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

    sub = payload.get("sub")
    if not sub:
        raise HTTPException(status_code=401, detail="Token missing sub claim")

    return sub


async def verify_auth(
    authorization: Optional[str] = Header(default=None),
    x_api_key: Optional[str] = Header(default=None),
) -> AuthResult:
    """
    Dual auth: accepts either a Supabase JWT (Authorization: Bearer ...)
    or an API key (X-API-Key header). Returns AuthResult with user_id and method.
    """
    if authorization:
        user_id = verify_supabase_jwt(authorization)
        return AuthResult(user_id=user_id, auth_method="jwt")

    if x_api_key:
        secret = os.environ.get("API_SECRET_KEY")
        if not secret:
            raise HTTPException(status_code=500, detail="API_SECRET_KEY not configured")
        if x_api_key != secret:
            raise HTTPException(status_code=401, detail="Invalid API key")
        return AuthResult(user_id=None, auth_method="api_key")

    raise HTTPException(status_code=401, detail="Missing authentication")
