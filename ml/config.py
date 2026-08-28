import os
from pydantic import BaseModel

class MLConfig(BaseModel):
    sample_rate: int = 16000
    n_channels: int = 1
    chunk_seconds: float = 3.0
    sliding_window_seconds: float = 1.0
    min_audio_seconds: float = 0.5
    max_audio_seconds: float = 180.0
    
    # Model configuration
    model_path: str = os.getenv("MODEL_PATH", "models/wav2vec2_detector.pt")
    speaker_model_path: str = os.getenv("SPEAKER_MODEL_PATH", "models/speaker_ecapa.pt")
    use_demo_fallback: bool = os.getenv("USE_DEMO_FALLBACK_IF_MISSING", "true").lower() == "true"

ml_config = MLConfig()
