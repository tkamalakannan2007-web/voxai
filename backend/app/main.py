import sys
import os
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.middleware.rate_limiter import RateLimiterMiddleware

# Add project root to sys.path so ml imports work cleanly
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))

from ml.contract_check import verify_model_contract
from app.api.v1.router import api_router
from app.api.v1.endpoints import stream
from app.db.init_db import init_db

# Initialize database tables & seed data
try:
    init_db()
except Exception as e:
    print(f"[Main] Database init warning: {e}")

app = FastAPI(
    title=settings.PROJECT_NAME,
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    description="VoxShield AI - Real-Time Detection and Prevention of Voice Cloning Impersonation Attacks"
)

# 1. CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 2. Rate Limiter Middleware
app.add_middleware(RateLimiterMiddleware, max_requests=60, time_window_seconds=60)

# 3. Security Headers Middleware
@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Content-Security-Policy"] = "default-src 'self'"
    return response

# 4. Global 500 Exception Handler (Mask internal Python stack traces & DB paths)
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    # Log internally if needed, return sanitized response to client
    return JSONResponse(
        status_code=500,
        content={"detail": "An internal server error occurred."}
    )

# Include API v1 router & WebSocket stream router
app.include_router(api_router, prefix=settings.API_V1_STR)
app.include_router(stream.router, prefix=settings.API_V1_STR)
app.include_router(stream.router, prefix="/ws")  # Root websocket path fallback

# Startup verification check
model_contract_status = verify_model_contract()

@app.get("/")
def root():
    return {
        "system": settings.PROJECT_NAME,
        "tagline": "Detect. Verify. Prevent.",
        "status": "ONLINE",
        "docs": "/docs"
    }

@app.get(f"{settings.API_V1_STR}/system/health")
def health_check():
    return {
        "status": "ONLINE",
        "environment": settings.ENVIRONMENT,
        "database_url_configured": bool(settings.DATABASE_URL),
        "model_contract": model_contract_status,
        "version": "1.0.0"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host=settings.HOST, port=settings.PORT, reload=True)
