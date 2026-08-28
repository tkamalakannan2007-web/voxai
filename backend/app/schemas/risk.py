from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any

class RiskEvaluationRequest(BaseModel):
    synthetic_probability: float = Field(..., ge=0.0, le=1.0)
    model_confidence: float = Field(..., ge=0.0, le=1.0)
    speaker_similarity: Optional[float] = Field(None, ge=0.0, le=1.0)
    audio_quality_rating: str = Field("GOOD", description="GOOD | FAIR | POOR")
    is_demo_mode: bool = False

class RiskEvaluationResponse(BaseModel):
    risk_score: float = Field(..., description="Risk score from 0.0 to 100.0")
    risk_level: str = Field(..., description="LOW | MEDIUM | HIGH | CRITICAL")
    recommended_action: str
    reasons: List[str]
    synthetic_probability: float
    model_confidence: float
    speaker_similarity: Optional[float]
    audio_quality_rating: str
    is_demo_mode: bool
