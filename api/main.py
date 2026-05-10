import os
import base64
import io
import logging
from fastapi import FastAPI, HTTPException, Header, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, Literal, Tuple, List
import google.generativeai as genai  # pip install google-generativeai
from PIL import Image
import asyncio
from functools import partial
from dotenv import load_dotenv
from supabase import create_client, Client
from datetime import datetime
import uuid
import httpx
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from email.mime.image import MIMEImage
from auth import verify_token, require_pro_tier

# Configure structured logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    datefmt='%Y-%m-%d %H:%M:%S'
)
logger = logging.getLogger(__name__)

load_dotenv()

app = FastAPI(title="Video Intelligence API")

SUPABASE_URL = os.getenv("SUPABASE_URL") or os.getenv("NEXT_PUBLIC_SUPABASE_URL")
SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

supabase_client: Optional[Client] = None
if SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY:
    try:
        supabase_client = create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
        logger.info(f"Supabase client initialized successfully")
    except Exception as e:
        logger.error(f"Supabase initialization failed: {type(e).__name__}: {str(e)}", exc_info=True)
        supabase_client = None
else:
    missing = []
    if not SUPABASE_URL:
        missing.append("SUPABASE_URL")
    if not SUPABASE_SERVICE_ROLE_KEY:
        missing.append("SUPABASE_SERVICE_ROLE_KEY")
    logger.warning(f"Supabase credentials not found. Missing: {', '.join(missing)}. Database features disabled.")

# CORS Configuration - supports multiple origins from environment
ALLOWED_ORIGINS_STR = os.getenv("ALLOWED_ORIGINS", "http://localhost:3000")
ALLOWED_ORIGINS = [origin.strip() for origin in ALLOWED_ORIGINS_STR.split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

GEMINI_API_KEY = os.getenv("GEMINI_PRO_API_KEY")
if GEMINI_API_KEY:
    genai.configure(api_key=GEMINI_API_KEY)

class HealthResponse(BaseModel):
    status: str
    message: str
    supabase: Optional[str] = None
    gemini: Optional[str] = None

class AnalyzeImageRequest(BaseModel):
    image_base64: str

class AnalyzeImageResponse(BaseModel):
    is_threat: bool
    description: str
    confidence: float
    severity_level: Literal["low", "medium", "high"]

@app.get("/", response_model=HealthResponse)
async def root():
    return {"status": "ok", "message": "Video Intelligence API"}

@app.get("/health", response_model=HealthResponse)
async def health():
    """Health check endpoint - verifies backend and Supabase connectivity"""
    health_status = {
        "status": "ok",
        "message": "Service is healthy",
        "supabase": "connected" if supabase_client else "disconnected",
        "gemini": "configured" if GEMINI_API_KEY else "not_configured"
    }
    
    # Test Supabase connection if available
    if supabase_client:
        try:
            # Simple query to verify connection
            supabase_client.table("events").select("id").limit(1).execute()
            logger.debug("Health check: Supabase connection verified")
        except Exception as e:
            logger.warning(f"Health check: Supabase connection failed: {str(e)}")
            health_status["supabase"] = "error"
            health_status["status"] = "degraded"
    
    return health_status

def validate_image_data(image_base64: str) -> tuple[bytes, str]:
    """Validate and decode base64 image data with comprehensive checks"""
    try:
        # Length check first (base64 is ~33% larger than binary)
        if len(image_base64) > 15 * 1024 * 1024:  # ~11MB base64 = ~8MB binary
            raise ValueError("Image data too large")
        
        if not image_base64.startswith("data:image/"):
            raise ValueError("Invalid image format - must start with data:image/")
        
        if "," not in image_base64:
            raise ValueError("Invalid base64 format - missing data separator")
        
        header, data = image_base64.split(",", 1)
        
        if not data or len(data) < 100:  # Minimum reasonable image size
            raise ValueError("Image data too small or empty")
        
        mime_type = header.split(":")[1].split(";")[0]
        
        if mime_type not in ["image/jpeg", "image/jpg", "image/png"]:
            raise ValueError("Only JPG and PNG images are allowed")
        
        # Decode with size limit
        try:
            image_bytes = base64.b64decode(data, validate=True)
        except Exception as e:
            raise ValueError(f"Invalid base64 encoding: {str(e)}")
        
        if len(image_bytes) > 10 * 1024 * 1024:
            raise ValueError("File size must be less than 10MB")
        
        if len(image_bytes) < 100:  # Minimum file size
            raise ValueError("Image file too small")
        
        # Verify it's a valid image
        img = Image.open(io.BytesIO(image_bytes))
        img.verify()
        
        return image_bytes, mime_type
    except HTTPException:
        raise
    except ValueError as e:
        logger.warning(f"Image validation failed: {str(e)}")
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"Unexpected validation error: {str(e)}", exc_info=True)
        raise HTTPException(status_code=400, detail="Invalid image data")

async def analyze_with_gemini(image_bytes: bytes, mime_type: str) -> dict:
    if not GEMINI_API_KEY:
        raise HTTPException(status_code=503, detail="Gemini API key not configured")
    
    try:
        model = genai.GenerativeModel('gemini-pro-vision')
        
        img = Image.open(io.BytesIO(image_bytes))
        
        prompt = """Analyze this security monitoring image and determine if there is any threat or suspicious activity. 
        Respond with a JSON object containing:
        - is_threat: boolean (true if threat detected, false otherwise)
        - description: string (brief description of what you see)
        - confidence: float (0.0 to 1.0, your confidence in the assessment)
        - severity_level: string (one of: "low", "medium", "high")
        
        Focus on: unauthorized persons, suspicious objects, security breaches, unusual activity.
        If the image is normal/empty/static, set is_threat to false and severity_level to "low"."""
        
        loop = asyncio.get_event_loop()
        response = await loop.run_in_executor(
            None,
            partial(model.generate_content, [prompt, img])
        )
        
        result_text = response.text.strip()
        
        if "```json" in result_text:
            start = result_text.find("```json") + 7
            end = result_text.find("```", start)
            if end == -1:
                end = len(result_text)
            result_text = result_text[start:end].strip()
        elif result_text.startswith("```"):
            result_text = result_text[3:]
        if result_text.endswith("```"):
            result_text = result_text[:-3]
        result_text = result_text.strip()
        
        import json
        import re
        
        json_match = re.search(r'\{[^{}]*\}', result_text, re.DOTALL)
        if json_match:
            result_text = json_match.group(0)
        
        result = json.loads(result_text)
        
        if not isinstance(result, dict):
            raise ValueError("Invalid response format")
        
        is_threat = bool(result.get("is_threat", False))
        description = str(result.get("description", "No threat detected"))
        confidence = float(result.get("confidence", 0.5))
        confidence = max(0.0, min(1.0, confidence))
        severity_level = result.get("severity_level", "low")
        
        if severity_level not in ["low", "medium", "high"]:
            severity_level = "low"
        
        return {
            "is_threat": is_threat,
            "description": description,
            "confidence": confidence,
            "severity_level": severity_level
        }
    except asyncio.TimeoutError:
        raise HTTPException(status_code=504, detail="Analysis timeout")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")

async def save_analysis_result(user_id: Optional[str], result: dict, image_ref: Optional[str] = None, video_frame_ref: Optional[str] = None, audio_ref: Optional[str] = None, behavior_prediction: Optional[str] = None):
    if not supabase_client:
        logger.error("Supabase client not initialized - cannot save analysis result")
        return
    
    try:
        analysis_data = {
            "user_id": user_id,
            "image_ref": image_ref,
            "video_frame_ref": video_frame_ref,
            "audio_ref": audio_ref,
            "is_threat": result["is_threat"],
            "description": result["description"],
            "confidence": float(result["confidence"]),
            "severity_level": result["severity_level"]
        }
        
        if behavior_prediction:
            analysis_data["behavior_prediction"] = behavior_prediction
        
        response = supabase_client.table("analysis_results").insert(analysis_data).execute()
        if hasattr(response, 'data') and response.data:
            logger.info(f"Analysis result saved: {response.data[0]['id']}")
        else:
            logger.error(f"Analysis result insert returned no data. Response: {response}")
        
        event_type = "image_analyzed"
        event_data = {
            "user_id": user_id,
            "type": event_type,
            "description": f"Image analyzed: {result['description']}",
            "severity_level": result["severity_level"],
            "confidence": float(result["confidence"])
        }
        
        event_response = supabase_client.table("events").insert(event_data).execute()
        if hasattr(event_response, 'data') and event_response.data:
            logger.info(f"Event saved: {event_response.data[0]['id']}")
        else:
            logger.error(f"Event insert returned no data. Response: {event_response}")
    except Exception as e:
        logger.error(f"Failed to save to Supabase: {type(e).__name__}: {str(e)}", exc_info=True)

async def analyze_with_motion_detection(image_bytes: bytes, mime_type: str) -> dict:
    try:
        img = Image.open(io.BytesIO(image_bytes))
        width, height = img.size
        
        neutral_gray = 128
        total_pixels = width * height
        diff_count = 0
        
        pixels = img.load()
        for y in range(height):
            for x in range(width):
                r, g, b = pixels[x, y][:3]
                avg = (r + g + b) / 3
                if abs(avg - neutral_gray) > 30:
                    diff_count += 1
        
        motion_level = (diff_count / total_pixels) * 100
        is_threat = motion_level > 0.1
        
        return {
            "is_threat": is_threat,
            "description": f"Motion detection: {motion_level:.2f}% activity detected" if is_threat else "No significant activity detected",
            "confidence": min(motion_level / 100.0, 1.0),
            "severity_level": "high" if motion_level > 5.0 else "medium" if motion_level > 1.0 else "low"
        }
    except Exception as e:
        return {
            "is_threat": False,
            "description": "Analysis completed",
            "confidence": 0.5,
            "severity_level": "low"
        }

@app.post("/analyze_image_free", response_model=AnalyzeImageResponse)
async def analyze_image_free(
    request: AnalyzeImageRequest,
    auth: Tuple[str, str] = Depends(verify_token)
):
    """Free tier image analysis endpoint - rate limited via check_rate_limit"""
    try:
        user_id, tier = auth
        logger.info(f"Free analysis request from user {user_id}")
        
        image_bytes, mime_type = validate_image_data(request.image_base64)
        
        result = await asyncio.wait_for(
            analyze_with_motion_detection(image_bytes, mime_type),
            timeout=10.0
        )
        
        asyncio.create_task(save_analysis_result(user_id, result))
        logger.info(f"Free analysis completed for user {user_id}")
        
        return AnalyzeImageResponse(**result)
    except HTTPException:
        raise
    except asyncio.TimeoutError:
        logger.error(f"Free analysis timeout for user {user_id}")
        raise HTTPException(status_code=504, detail="Analysis timeout - please try again")
    except Exception as e:
        logger.error(f"Free analysis failed for user {user_id}: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Processing failed: {str(e)}")

@app.post("/analyze_image_pro", response_model=AnalyzeImageResponse)
async def analyze_image_pro(
    request: AnalyzeImageRequest,
    auth: Tuple[str, str] = Depends(require_pro_tier)
):
    try:
        user_id, tier = auth
        image_bytes, mime_type = validate_image_data(request.image_base64)
        
        result = await asyncio.wait_for(
            analyze_with_gemini(image_bytes, mime_type),
            timeout=30.0
        )
        
        asyncio.create_task(save_analysis_result(user_id, result))
        
        return AnalyzeImageResponse(**result)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Processing failed: {str(e)}")

@app.get("/check_rate_limit")
async def check_rate_limit(
    auth: Tuple[str, str] = Depends(verify_token)
):
    """Check current rate limit status for user."""
    try:
        user_id, tier = auth
        
        if not supabase_client:
            return {
                "daily_count": 0,
                "hourly_count": 0,
                "last_call_time": None,
                "daily_limit": 100 if tier == "pro" else 5,
                "hourly_limit": 100 if tier == "pro" else 1,
                "cooldown_seconds": 60 if tier == "pro" else 3600
            }
        
        now = datetime.utcnow()
        today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
        hour_start = now.replace(minute=0, second=0, microsecond=0)
        
        daily_limit = 100 if tier == "pro" else 5
        hourly_limit = 100 if tier == "pro" else 1
        cooldown_seconds = 60 if tier == "pro" else 3600
        
        try:
            rate_limit_data = supabase_client.table("ai_rate_limits").select("*").eq("user_id", user_id).execute()
            
            if hasattr(rate_limit_data, 'data') and rate_limit_data.data:
                record = rate_limit_data.data[0]
                last_call = datetime.fromisoformat(record["last_call_time"].replace('Z', '+00:00')) if record.get("last_call_time") else None
                
                daily_count = record.get("daily_count", 0)
                hourly_count = record.get("hourly_count", 0)
                
                if last_call and last_call.date() < today_start.date():
                    daily_count = 0
                if last_call and last_call < hour_start:
                    hourly_count = 0
                
                return {
                    "daily_count": daily_count,
                    "hourly_count": hourly_count,
                    "last_call_time": record.get("last_call_time"),
                    "daily_limit": daily_limit,
                    "hourly_limit": hourly_limit,
                    "cooldown_seconds": cooldown_seconds
                }
        except Exception:
            pass
        
        return {
            "daily_count": 0,
            "hourly_count": 0,
            "last_call_time": None,
            "daily_limit": daily_limit,
            "hourly_limit": hourly_limit,
            "cooldown_seconds": cooldown_seconds
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Rate limit check failed: {str(e)}")

@app.post("/record_ai_call")
async def record_ai_call(
    auth: Tuple[str, str] = Depends(verify_token)
):
    """Record an AI call for rate limiting."""
    try:
        user_id, tier = auth
        
        if not supabase_client:
            return {"status": "ok", "message": "Rate limiting disabled"}
        
        now = datetime.utcnow()
        today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
        hour_start = now.replace(minute=0, second=0, microsecond=0)
        
        try:
            rate_limit_data = supabase_client.table("ai_rate_limits").select("*").eq("user_id", user_id).execute()
            
            if hasattr(rate_limit_data, 'data') and rate_limit_data.data:
                record = rate_limit_data.data[0]
                last_call = datetime.fromisoformat(record["last_call_time"].replace('Z', '+00:00')) if record.get("last_call_time") else None
                
                daily_count = record.get("daily_count", 0)
                hourly_count = record.get("hourly_count", 0)
                
                if last_call and last_call.date() < today_start.date():
                    daily_count = 0
                if last_call and last_call < hour_start:
                    hourly_count = 0
                
                daily_count += 1
                hourly_count += 1
                
                supabase_client.table("ai_rate_limits").update({
                    "daily_count": daily_count,
                    "hourly_count": hourly_count,
                    "last_call_time": now.isoformat()
                }).eq("user_id", user_id).execute()
            else:
                supabase_client.table("ai_rate_limits").insert({
                    "user_id": user_id,
                    "daily_count": 1,
                    "hourly_count": 1,
                    "last_call_time": now.isoformat()
                }).execute()
        except Exception as e:
            print(f"Failed to update rate limit: {e}")
            try:
                supabase_client.table("ai_rate_limits").insert({
                    "user_id": user_id,
                    "daily_count": 1,
                    "hourly_count": 1,
                    "last_call_time": now.isoformat()
                }).execute()
            except Exception:
                pass
        
        return {"status": "ok", "message": "AI call recorded"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to record AI call: {str(e)}")


class AnalyzeEventRequest(BaseModel):
    video_frame: str  # base64
    audio_clip: Optional[str] = None  # base64
    user_context: Optional[str] = None

class AnalyzeEventResponse(BaseModel):
    is_threat: bool
    description: str
    confidence: float
    severity: Literal["low", "medium", "high"]
    behavior_prediction: str

class LabelEventRequest(BaseModel):
    image_data: Optional[str] = None  # base64
    video_frame_ref: Optional[str] = None
    label: Literal["normal", "suspicious", "ignore"]
    description: Optional[str] = None

async def get_user_labels(user_id: str) -> List[dict]:
    """Get user labels for training the AI model."""
    if not supabase_client:
        return []
    
    try:
        response = supabase_client.table("user_labels").select("*").eq("user_id", user_id).order("created_at", desc=True).limit(100).execute()
        if hasattr(response, 'data') and response.data:
            return response.data
        return []
    except Exception as e:
        logger.error(f"Failed to fetch user labels: {type(e).__name__}: {str(e)}", exc_info=True)
        return []

async def analyze_with_gemini_multimodal(image_bytes: bytes, mime_type: str, audio_bytes: Optional[bytes] = None, user_labels: Optional[List[dict]] = None, user_context: Optional[str] = None) -> dict:
    """Analyze with Gemini Pro, supporting video frame + audio + user labels."""
    if not GEMINI_API_KEY:
        raise HTTPException(status_code=503, detail="Gemini API key not configured")
    
    try:
        model = genai.GenerativeModel('gemini-pro-vision')
        
        img = Image.open(io.BytesIO(image_bytes))
        
        # Build prompt with user labels context
        label_context = ""
        if user_labels:
            label_examples = []
            for label in user_labels[:20]:  # Use up to 20 most recent labels
                label_type = label.get("label", "")
                label_desc = label.get("description", "")
                if label_desc:
                    label_examples.append(f"- {label_type.upper()}: {label_desc}")
            
            if label_examples:
                label_context = "\n\nUser training examples (use these to reduce false positives):\n" + "\n".join(label_examples)
        
        context_note = ""
        if user_context:
            context_note = f"\n\nUser context: {user_context}"
        
        # Simplified prompt for manual explanations (max 3 sentences)
        prompt = f"""Analyze this security monitoring image and provide a brief explanation (MAX 3 SENTENCES, plain English).

{label_context}{context_note}

Respond ONLY with valid JSON (no markdown):
{{
  "is_threat": boolean,
  "description": "Brief explanation in MAX 3 sentences. Plain English. No marketing language. Example: 'A person remained near the entrance for ~12 seconds. This exceeds normal pass-through behavior. Confidence: 87%.'",
  "confidence": 0.0-1.0,
  "severity": "low" or "medium" or "high",
  "behavior_prediction": "loitering" or "normal_movement" or "object_carrying" or "repeated_pattern" or "abnormal_movement" or "none"
}}"""

        # Note: Gemini Pro Vision doesn't directly support audio, but we mention it in the prompt
        # In a production system, you'd use Gemini's audio capabilities or process audio separately
        
        loop = asyncio.get_event_loop()
        response = await loop.run_in_executor(
            None,
            partial(model.generate_content, [prompt, img])
        )
        
        result_text = response.text.strip()
        
        # Extract JSON from response
        if "```json" in result_text:
            start = result_text.find("```json") + 7
            end = result_text.find("```", start)
            if end == -1:
                end = len(result_text)
            result_text = result_text[start:end].strip()
        elif result_text.startswith("```"):
            result_text = result_text[3:]
        if result_text.endswith("```"):
            result_text = result_text[:-3]
        result_text = result_text.strip()
        
        import json
        import re
        
        json_match = re.search(r'\{[^{}]*\}', result_text, re.DOTALL)
        if json_match:
            result_text = json_match.group(0)
        
        result = json.loads(result_text)
        
        if not isinstance(result, dict):
            raise ValueError("Invalid response format")
        
        is_threat = bool(result.get("is_threat", False))
        description = str(result.get("description", "No threat detected"))
        confidence = float(result.get("confidence", 0.5))
        confidence = max(0.0, min(1.0, confidence))
        severity = result.get("severity", result.get("severity_level", "low"))
        
        if severity not in ["low", "medium", "high"]:
            severity = "low"
        
        behavior_prediction = str(result.get("behavior_prediction", "none"))
        
        return {
            "is_threat": is_threat,
            "description": description,
            "confidence": confidence,
            "severity": severity,
            "behavior_prediction": behavior_prediction
        }
    except asyncio.TimeoutError:
        raise HTTPException(status_code=504, detail="Analysis timeout")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")

async def update_event(event_id: str, updates: dict):
    """Update an existing event in Supabase."""
    if not supabase_client:
        logger.error("Supabase client not initialized - cannot update event")
        return None
    
    try:
        response = supabase_client.table("events").update(updates).eq("id", event_id).execute()
        if hasattr(response, 'data') and response.data:
            logger.info(f"Event updated: {event_id}")
            return response.data[0]
        else:
            logger.error(f"Event update returned no data. Response: {response}")
            return None
    except Exception as e:
        logger.error(f"Failed to update event: {type(e).__name__}: {str(e)}", exc_info=True)
        import traceback
        traceback.print_exc()
        return None

@app.post("/analyze_event", response_model=AnalyzeEventResponse)
async def analyze_event(
    request: AnalyzeEventRequest,
    auth: Tuple[str, str] = Depends(verify_token)
):
    """Multi-modal analysis endpoint: video frame + audio + user context."""
    try:
        user_id, tier = auth
        
        # Validate video frame
        if not request.video_frame.startswith("data:image/"):
            raise HTTPException(status_code=400, detail="Invalid video frame format")
        
        header, data = request.video_frame.split(",", 1)
        mime_type = header.split(":")[1].split(";")[0]
        
        if mime_type not in ["image/jpeg", "image/jpg", "image/png"]:
            raise HTTPException(status_code=400, detail="Only JPG and PNG images are allowed")
        
        image_bytes = base64.b64decode(data)
        
        if len(image_bytes) > 10 * 1024 * 1024:
            raise HTTPException(status_code=400, detail="Image size must be less than 10MB")
        
        # Validate audio if provided
        audio_bytes = None
        if request.audio_clip:
            try:
                if request.audio_clip.startswith("data:audio/"):
                    audio_header, audio_data = request.audio_clip.split(",", 1)
                    audio_bytes = base64.b64decode(audio_data)
                    if len(audio_bytes) > 5 * 1024 * 1024:  # 5MB limit for audio
                        raise HTTPException(status_code=400, detail="Audio size must be less than 5MB")
            except Exception as e:
                print(f"Warning: Failed to decode audio: {e}")
                audio_bytes = None
        
        # Get user labels for context
        user_labels_list = await get_user_labels(user_id)
        user_labels = user_labels_list if tier == "pro" or len(user_labels_list) <= 50 else []
        
        # Analyze with Gemini (reduced timeout for faster responses)
        result = await asyncio.wait_for(
            analyze_with_gemini_multimodal(
                image_bytes, 
                mime_type, 
                audio_bytes, 
                user_labels,
                request.user_context
            ),
            timeout=20.0
        )
        
        # Save analysis result
        video_frame_ref = None  # Could store in storage and get ref
        audio_ref = None  # Could store in storage and get ref
        
        asyncio.create_task(save_analysis_result(
            user_id, 
            result,
            video_frame_ref=video_frame_ref,
            audio_ref=audio_ref,
            behavior_prediction=result.get("behavior_prediction")
        ))
        
        return AnalyzeEventResponse(
            is_threat=result["is_threat"],
            description=result["description"],
            confidence=result["confidence"],
            severity=result["severity"],
            behavior_prediction=result["behavior_prediction"]
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Processing failed: {str(e)}")

@app.post("/label_event")
async def label_event(
    request: LabelEventRequest,
    auth: Tuple[str, str] = Depends(verify_token)
):
    """Allow users to label events for training (free: 50 limit, pro: unlimited)."""
    try:
        user_id, tier = auth
        
        if not supabase_client:
            raise HTTPException(status_code=500, detail="Supabase client not initialized")
        
        # Check label limit for free tier
        if tier == "free":
            try:
                label_data = supabase_client.table("user_labels").select("id").eq("user_id", user_id).execute()
                label_count = len(label_data.data) if hasattr(label_data, 'data') and label_data.data else 0
                
                if label_count >= 50:
                    raise HTTPException(status_code=403, detail="Free tier limit: 50 labeled samples. Upgrade to pro for unlimited.")
            except HTTPException:
                raise
            except Exception as e:
                print(f"Warning: Failed to check label count: {e}")
        
        # Validate that at least one identifier is provided
        if not request.image_data and not request.video_frame_ref:
            raise HTTPException(status_code=400, detail="Either image_data or video_frame_ref must be provided")
        
        # Insert label
        label_data = {
            "user_id": user_id,
            "label": request.label,
            "description": request.description
        }
        
        if request.image_data:
            label_data["image_data"] = request.image_data
        if request.video_frame_ref:
            label_data["video_frame_ref"] = request.video_frame_ref
        
        response = supabase_client.table("user_labels").insert(label_data).execute()
        
        if hasattr(response, 'data') and response.data:
            return {"status": "ok", "message": "Label saved", "id": response.data[0]["id"]}
        else:
            raise HTTPException(status_code=500, detail="Failed to save label")
            
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save label: {str(e)}")

@app.get("/user_labels")
async def get_labels(
    auth: Tuple[str, str] = Depends(verify_token)
):
    """Get user's labels."""
    try:
        user_id, tier = auth
        
        labels = await get_user_labels(user_id)
        
        return {
            "labels": labels,
            "count": len(labels),
            "limit": None if tier == "pro" else 50
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch labels: {str(e)}")

@app.delete("/user_labels/{label_id}")
async def delete_label(
    label_id: str,
    auth: Tuple[str, str] = Depends(verify_token)
):
    """Delete a user label."""
    try:
        user_id, tier = auth
        
        if not supabase_client:
            raise HTTPException(status_code=500, detail="Supabase client not initialized")
        
        response = supabase_client.table("user_labels").delete().eq("id", label_id).eq("user_id", user_id).execute()
        
        return {"status": "ok", "message": "Label deleted"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to delete label: {str(e)}")


class ForgotPasswordRequest(BaseModel):
    email: str


@app.post("/forgot_password")
async def forgot_password(request: ForgotPasswordRequest):
    """Send password reset email to user."""
    try:
        if not supabase_client:
            raise HTTPException(status_code=500, detail="Supabase client not initialized")
        
        email = request.email.strip().lower()
        if not email:
            raise HTTPException(status_code=400, detail="Email is required")
        
        # Use Supabase Auth to send password reset email
        try:
            response = supabase_client.auth.reset_password_for_email(
                email,
                {
                    "redirect_to": f"{os.getenv('NEXT_PUBLIC_API_URL', 'http://localhost:3000')}/reset-password"
                }
            )
            
            # Supabase doesn't return an error if email doesn't exist (security best practice)
            # So we always return success
            return {
                "status": "success",
                "message": "If an account exists with this email, a password reset link has been sent."
            }
        except Exception as e:
            # Still return success to prevent email enumeration
            print(f"Password reset error (not exposed to user): {e}")
            return {
                "status": "success",
                "message": "If an account exists with this email, a password reset link has been sent."
            }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to process password reset: {str(e)}")


async def explain_event_background(event_id: str, user_id: str):
    """Background task to analyze event and update Supabase."""
    original_description = None
    try:
        if not supabase_client:
            print(f"ERROR: [explain_event_background] Supabase client not initialized for event {event_id}")
            return
        
        # Get event to find media reference
        event_response = supabase_client.table("events").select("*").eq("id", event_id).eq("user_id", user_id).execute()
        
        if not event_response.data or len(event_response.data) == 0:
            print(f"ERROR: [explain_event_background] Event {event_id} not found")
            return
        
        event = event_response.data[0]
        original_description = event.get("description", "Motion detected")
        media_ref = event.get("media_ref")
        
        print(f"DEBUG: [explain_event_background] Event {event_id} found, media_ref: {media_ref}")
        
        # Get screenshot if available
        image_bytes = None
        mime_type = "image/jpeg"
        
        if media_ref:
            # Get most recent screenshot for this alert (descending order to get newest first)
            screenshot_response = supabase_client.table("alert_screenshots").select("image_data").eq("alert_id", media_ref).eq("user_id", user_id).order("timestamp", desc=True).limit(1).execute()
            if screenshot_response.data and len(screenshot_response.data) > 0:
                image_data = screenshot_response.data[0].get("image_data")
                if image_data and image_data.startswith("data:image/"):
                    header, data = image_data.split(",", 1)
                    mime_type = header.split(":")[1].split(";")[0]
                    image_bytes = base64.b64decode(data)
        
        if not image_bytes:
            # Update event with error message
            supabase_client.table("events").update({
                "description": f"{original_description} (AI explanation unavailable: no image found)"
            }).eq("id", event_id).execute()
            print(f"ERROR: [explain_event_background] No image found for event {event_id}")
            return
        
        # Get user labels
        user_labels_list = await get_user_labels(user_id)
        
        # Analyze with Gemini
        result = await analyze_with_gemini_multimodal(image_bytes, mime_type, None, user_labels_list, None)
        
        # Update event in Supabase
        update_data = {
            "description": result["description"],
            "confidence": result["confidence"],
            "severity_level": result["severity"]
        }
        
        supabase_client.table("events").update(update_data).eq("id", event_id).execute()
        print(f"SUCCESS: [explain_event_background] Event {event_id} updated with AI explanation")
        
    except Exception as e:
        print(f"ERROR: [explain_event_background] Failed for event {event_id}: {type(e).__name__}: {str(e)}")
        import traceback
        traceback.print_exc()
        
        # Update event with error message
        try:
            if supabase_client:
                error_msg = str(e)[:100]  # Limit error message length
                supabase_client.table("events").update({
                    "description": f"{original_description or 'Motion detected'} (AI explanation unavailable: {error_msg})"
                }).eq("id", event_id).execute()
        except Exception as update_error:
            print(f"ERROR: [explain_event_background] Failed to update error message: {update_error}")


class SaveScreenshotRequest(BaseModel):
    image_base64: str
    alert_id: str
    timestamp: Optional[str] = None

@app.post("/save_alert_screenshot")
async def save_alert_screenshot(
    request: SaveScreenshotRequest,
    auth: Tuple[str, str] = Depends(verify_token)
):
    """Save a screenshot for an alert."""
    try:
        user_id, tier = auth
        
        if not supabase_client:
            raise HTTPException(status_code=500, detail="Supabase client not initialized")
        
        # Validate image
        if not request.image_base64.startswith("data:image/"):
            raise HTTPException(status_code=400, detail="Invalid image format")
        
        # Save screenshot to Supabase
        screenshot_data = {
            "user_id": user_id,
            "alert_id": request.alert_id,
            "image_data": request.image_base64,
            "timestamp": request.timestamp or datetime.now().isoformat()
        }
        
        response = supabase_client.table("alert_screenshots").insert(screenshot_data).execute()
        
        if not response.data:
            raise HTTPException(status_code=500, detail="Failed to save screenshot")
        
        return {"status": "ok", "message": "Screenshot saved", "id": response.data[0]["id"]}
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save screenshot: {str(e)}")

@app.post("/events/{event_id}/explain")
async def explain_event(
    event_id: str,
    auth: Tuple[str, str] = Depends(verify_token)
):
    """Start AI explanation for an event. Returns immediately, analysis runs in background."""
    try:
        user_id, tier = auth
        
        if not supabase_client:
            raise HTTPException(status_code=500, detail="Supabase client not initialized")
        
        # Verify event exists and belongs to user
        event_response = supabase_client.table("events").select("id").eq("id", event_id).eq("user_id", user_id).execute()
        
        if not event_response.data or len(event_response.data) == 0:
            raise HTTPException(status_code=404, detail="Event not found")
        
        # Start background task (non-blocking)
        asyncio.create_task(explain_event_background(event_id, user_id))
        
        # Return immediately
        return {"status": "started", "message": "AI analysis started"}
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to start explanation: {str(e)}")


