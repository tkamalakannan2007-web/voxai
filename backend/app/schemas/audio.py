from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any

class AudioQualityMetrics(BaseModel):
    rms: float = Field(..., description="Root Mean Square amplitude")
    snr_db_estimate: float = Field(..., description="Estimated Signal-to-Noise Ratio in dB")
    clipping_ratio: float = Field(..., description="Percentage of clipped samples (0.0 to 1.0)")
    silence_ratio: float = Field(..., description="Percentage of silent frames (0.0 to 1.0)")
    quality_rating: str = Field(..., description="GOOD | FAIR | POOR")
    can_confidently_analyze: bool = Field(..., description="False if quality is POOR")
    warning_message: Optional[str] = None

class AudioMetadata(BaseModel):
    id: str
    original_filename: str
    stored_filename: str
    file_size_bytes: int
    format: str
    duration_seconds: float
    sample_rate: int
    channels: int
    audio_url: str
    quality: AudioQualityMetrics
    created_at: str

class AudioUploadResponse(BaseModel):
    success: bool
    message: str
    data: AudioMetadata
