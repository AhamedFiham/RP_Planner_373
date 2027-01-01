"""Shared request dependencies for the component routers."""

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt

from app.api import auth

bearer = HTTPBearer(auto_error=False)


def current_workspace(credentials: HTTPAuthorizationCredentials | None = Depends(bearer)):
    """Return the signed-in account that owns the requested private records."""
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(status_code=401, detail="Sign in to access clinic records.", headers={"WWW-Authenticate": "Bearer"})
    try:
        payload = jwt.decode(credentials.credentials, auth.SECRET, algorithms=[auth.ALGORITHM], options={"require_exp": True, "require_sub": True})
        owner = payload.get("sub")
        if not isinstance(owner, str) or not owner:
            raise JWTError("Missing account")
    except JWTError:
        raise HTTPException(status_code=401, detail="Your session is invalid or expired. Sign in again.", headers={"WWW-Authenticate": "Bearer"})
    if auth.find(owner) is None:
        raise HTTPException(status_code=401, detail="This account no longer exists. Sign in again.")
    return owner
