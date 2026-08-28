from typing import List, Optional
from pydantic import BaseModel, Field
from fastapi import APIRouter, HTTPException
from app.schemas.risk import RiskEvaluationRequest, RiskEvaluationResponse
from app.services.risk_engine import risk_engine
from app.services.explanation_service import explanation_service

router = APIRouter(prefix="/risk", tags=["risk"])

class RiskExplainRequest(BaseModel):
    synthetic_probability: float
    speaker_similarity: Optional[float] = None
    confidence: float = 0.90
    risk_level: str = "HIGH"
    audio_quality: str = "GOOD"
    reasons: List[str] = Field(default_factory=list)

class RiskExplainResponse(BaseModel):
    explanation: str
    llm_used: bool
    provider: str

@router.post("/evaluate", response_model=RiskEvaluationResponse)
async def evaluate_risk(request: RiskEvaluationRequest):
    """
    Evaluate combined voice security risk score and security action recommendation.
    Synthesizes synthetic probability, speaker identity similarity, model confidence, and audio quality.
    """
    result = risk_engine.evaluate(
        synthetic_probability=request.synthetic_probability,
        model_confidence=request.model_confidence,
        speaker_similarity=request.speaker_similarity,
        audio_quality_rating=request.audio_quality_rating,
        is_demo_mode=request.is_demo_mode
    )
    return RiskEvaluationResponse(**result)

@router.post("/explain", response_model=RiskExplainResponse)
async def explain_risk_metrics(request: RiskExplainRequest):
    """
    Generate natural language explanation of deepfake metrics and security decision.
    Operates deterministically by default; uses LLM if configured and available.
    """
    result = await explanation_service.explain_risk(
        synthetic_probability=request.synthetic_probability,
        speaker_similarity=request.speaker_similarity,
        confidence=request.confidence,
        risk_level=request.risk_level,
        audio_quality=request.audio_quality,
        reasons=request.reasons
    )
    return RiskExplainResponse(**result)
