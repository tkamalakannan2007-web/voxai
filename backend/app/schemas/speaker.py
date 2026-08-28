from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any

class VoiceProfileEnrollRequest(BaseModel):
    name: str = Field(..., description="Speaker Name (e.g. John Doe)")
    role: str = Field("Executive", description="Speaker Title / Security Role")
    audio_id: str = Field(..., description="Uploaded Audio ID to extract reference embedding from")

class VoiceProfile(BaseModel):
    speaker_id: str
    name: str
    role: str
    sample_rate: int
    enrolled_at: str

class SpeakerVerifyRequest(BaseModel):
    audio_id: str
    reference_speaker_id: str

class SpeakerVerifyResponse(BaseModel):
    status: str
    speaker_id: str
    speaker_name: str
    speaker_role: Optional[str] = None
    similarity_score: float
    match_status: str  # MATCH | MISMATCH | UNKNOWN_SPEAKER
    is_match: bool
    confidence: float
