from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any

class DetectionRecordSchema(BaseModel):
    id: str
    timestamp: str
    original_filename: str
    stored_filename: str
    format: str
    duration_seconds: float
    sample_rate: int
    synthetic_probability: Optional[float]
    authenticity_score: Optional[float]
    confidence_score: Optional[float]
    speaker_similarity: Optional[float]
    risk_score: float
    risk_level: str
    status: str
    reasons: List[str]
    audio_url: str
    is_demo_mode: bool

    class Config:
        from_attributes = True

class IncidentRecordSchema(BaseModel):
    id: str
    timestamp: str
    detection_id: Optional[str]
    risk_level: str
    synthetic_probability: float
    speaker_similarity: Optional[float]
    confidence: float
    source: str
    audio_reference: str
    status: str  # OPEN, UNDER_REVIEW, VERIFIED, DISMISSED, BLOCKED
    reasons: List[str]
    recommended_action: str

    class Config:
        from_attributes = True

class IncidentStatusUpdate(BaseModel):
    status: str = Field(..., description="OPEN | UNDER_REVIEW | VERIFIED | DISMISSED | BLOCKED")

class CreateIncidentRequest(BaseModel):
    detection_id: Optional[str] = None
    risk_level: str = "HIGH"
    synthetic_probability: float
    speaker_similarity: Optional[float] = None
    confidence: float = 0.90
    source: str = "SIMULATED_CALL"  # SIMULATED_CALL, LIVE_STREAM, WEB_ANALYSIS
    audio_reference: str = "simulated_call_recording.wav"
    reasons: List[str] = []
    recommended_action: str = "CHALLENGE_IDENTITY"
