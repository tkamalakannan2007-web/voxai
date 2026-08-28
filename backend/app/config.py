import os
from typing import List
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "VoxShield AI"
    API_V1_STR: str = "/api/v1"
    PORT: int = 8000
    HOST: str = "0.0.0.0"
    ENVIRONMENT: str = "development"
    
    # CORS
    CORS_ORIGINS: List[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]
    
    # Database
    DATABASE_URL: str = "sqlite:///./voxshield.db"
    
    # Audio Limits
    MAX_UPLOAD_MB: int = 25
    MIN_AUDIO_SECONDS: float = 0.5
    MAX_AUDIO_SECONDS: float = 180.0
    CHUNK_SECONDS: float = 3.0
    SLIDING_WINDOW_SECONDS: float = 1.0
    
    # AI Models
    MODEL_PATH: str = "models/wav2vec2_detector.pt"
    SPEAKER_MODEL_PATH: str = "models/speaker_ecapa.pt"
    USE_DEMO_FALLBACK_IF_MISSING: bool = True
    
    # Risk Engine Thresholds
    RISK_LOW_THRESHOLD: float = 0.35
    RISK_MEDIUM_THRESHOLD: float = 0.65
    RISK_HIGH_THRESHOLD: float = 0.85
    
    # Optional LLM
    LLM_PROVIDER: str = "none"
    LLM_API_KEY: str = ""

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"

settings = Settings()
