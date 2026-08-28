from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any

class ChunkPrediction(BaseModel):
    chunk_index: int
    start_sec: float
    end_sec: float
    synthetic_probability: float
    authenticity_score: float
    confidence: float
    is_suspicious: bool

class AnalysisRequest(BaseModel):
    audio_id: str
    is_demo_mode: bool = False

class AnalysisResponse(BaseModel):
    status: str
    audio_id: str
    original_filename: str
    synthetic_probability: Optional[float]
    authenticity_score: Optional[float]
    confidence: Optional[float]
    label: str  # REAL | SYNTHETIC | UNCERTAIN | MODEL NOT AVAILABLE
    is_synthetic: Optional[bool]
    chunks: List[ChunkPrediction]
    suspicious_segments: List[ChunkPrediction]
    latency_ms: float
    is_demo_mode: bool
    error: Optional[str] = None

class ModelStatusResponse(BaseModel):
    status: str
    architecture: str
    device: str
    is_loaded: bool
    sample_rate: int
    pytorch_version: str
