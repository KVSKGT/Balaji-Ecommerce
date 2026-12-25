import json
import logging
import threading
import time
import urllib.request
import uuid
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import jwt, JWTError
from core.config import settings
from services.supabase_storage_service import get_supabase_client

logger = logging.getLogger(__name__)
security = HTTPBearer()

_JWKS_TTL_SECONDS = 3600
_jwks_lock = threading.Lock()
_jwks_cache: dict[str, dict] = {}
_jwks_fetched_at: float = 0.0


def _fetch_jwks(force: bool = False) -> dict[str, dict]:
    global _jwks_cache, _jwks_fetched_at
    now = time.monotonic()
    with _jwks_lock:
        if not force and _jwks_cache and (now - _jwks_fetched_at) < _JWKS_TTL_SECONDS:
            return _jwks_cache

        jwks_url = f"{settings.SUPABASE_URL.rstrip('/')}/auth/v1/.well-known/jwks.json"
        req = urllib.request.Request(
            jwks_url,
            headers={"apikey": settings.SUPABASE_KEY},
        )
        with urllib.request.urlopen(req, timeout=5) as resp:
            data = json.loads(resp.read().decode("utf-8"))

        keys_by_kid: dict[str, dict] = {}
        for key in data.get("keys", []):
            kid = key.get("kid")
            if kid:
                keys_by_kid[kid] = key
        if keys_by_kid:
            _jwks_cache = keys_by_kid
            _jwks_fetched_at = now
        return _jwks_cache


def _verify_jwt_locally(token: str) -> dict | None:
    """Verify Supabase ES256/RS256 JWT in-memory using cached JWKS. Returns None to fall back."""
    try:
        header = jwt.get_unverified_header(token)
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    alg = header.get("alg")
    kid = header.get("kid")
    if alg not in ("ES256", "RS256") or not kid:
        return None

    try:
        keys = _fetch_jwks()
        jwk_key = keys.get(kid)
        if not jwk_key:
            keys = _fetch_jwks(force=True)
            jwk_key = keys.get(kid)
        if not jwk_key:
            return None

        expected_issuer = f"{settings.SUPABASE_URL.rstrip('/')}/auth/v1"
        payload = jwt.decode(
            token,
            jwk_key,
            algorithms=[alg],
            issuer=expected_issuer,
            options={"verify_aud": False},
        )
        return {
            "sub": str(payload["sub"]),
            "email": payload.get("email"),
            "app_metadata": payload.get("app_metadata") or {},
            "claims": payload,
        }
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token",
            headers={"WWW-Authenticate": "Bearer"},
        )
    except Exception as exc:
        logger.warning("Local JWKS verification unavailable; falling back to Supabase Auth: %s", exc)
        return None


def parse_user_uuid(user_id: str | None) -> uuid.UUID:
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User ID missing from authentication token",
        )
    try:
        return uuid.UUID(str(user_id))
    except (ValueError, TypeError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid user ID format in authentication token",
        )


def is_admin_user(user_payload: dict | None) -> bool:
    if not user_payload:
        return False
    app_meta = user_payload.get("app_metadata") or {}
    return str(app_meta.get("role") or "").strip().lower() == "admin"


def verify_token(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    token = credentials.credentials
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing authentication token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    local_user = _verify_jwt_locally(token)
    if local_user is not None:
        return local_user

    try:
        supabase = get_supabase_client()
        user_res = supabase.auth.get_user(token)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user_res or not user_res.user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return {
        "sub": str(user_res.user.id),
        "email": user_res.user.email,
        "app_metadata": user_res.user.app_metadata or {},
        "user": user_res.user,
    }


def get_current_user(payload: dict = Depends(verify_token)) -> dict:
    if not payload.get("sub"):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
        )
    return payload


def get_admin_user(current_user: dict = Depends(get_current_user)) -> dict:
    if not is_admin_user(current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized as admin",
        )
    return current_user
