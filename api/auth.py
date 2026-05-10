import os
import jwt
import logging
from fastapi import HTTPException, Header
from typing import Optional, Tuple
from supabase import Client

logger = logging.getLogger(__name__)

SUPABASE_URL = os.getenv("SUPABASE_URL") or os.getenv("NEXT_PUBLIC_SUPABASE_URL")
SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")
supabase_client: Optional[Client] = None

if SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY:
    try:
        from supabase import create_client
        supabase_client = create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
    except Exception:
        pass

def verify_token(authorization: Optional[str] = Header(None)) -> Tuple[str, str]:
    if not authorization:
        logger.warning("Authentication attempt without authorization header")
        raise HTTPException(status_code=401, detail="Authorization header missing")
    
    try:
        if not authorization.startswith("Bearer "):
            logger.warning("Authentication attempt with invalid format")
            raise HTTPException(status_code=401, detail="Invalid authorization format")
        
        token = authorization.split("Bearer ")[1]
        
        if not supabase_client:
            logger.error("Supabase client not initialized during auth")
            raise HTTPException(status_code=500, detail="Supabase client not initialized")
        
        try:
            response = supabase_client.auth.get_user(token)
            if not response or not response.user:
                logger.warning("Authentication failed: invalid token")
                raise HTTPException(status_code=401, detail="Invalid token")
            
            user = response.user
            user_id = user.id
            user_metadata = user.user_metadata or {}
            tier = user_metadata.get("tier", "free")
            
            if tier not in ["free", "pro"]:
                tier = "free"
            
            logger.debug(f"Authentication successful: user_id={user_id}, tier={tier}")
            return user_id, tier
        except HTTPException:
            raise
        except Exception as e:
            error_msg = str(e).lower()
            logger.warning(f"Token verification error: {str(e)}")
            if "invalid" in error_msg or "expired" in error_msg or "401" in error_msg:
                raise HTTPException(status_code=401, detail="Invalid or expired token")
            raise HTTPException(status_code=401, detail=f"Token verification failed: {str(e)}")
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Authentication failed: {str(e)}", exc_info=True)
        raise HTTPException(status_code=401, detail=f"Authentication failed: {str(e)}")

def require_pro_tier(authorization: Optional[str] = Header(None)) -> Tuple[str, str]:
    user_id, tier = verify_token(authorization)
    if tier != "pro":
        raise HTTPException(status_code=403, detail="Pro tier required for this feature")
    return user_id, tier

