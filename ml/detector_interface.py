from abc import ABC, abstractmethod
from typing import Dict, Any, Optional

class DeepfakeDetector(ABC):
    """
    Abstract interface for Voice Deepfake Detection Models.
    Enables modular swapping of models (e.g. Wav2Vec2, AASIST, Hubert, custom fine-tuned)
    without rewriting backend or UI layers.
    """

    @abstractmethod
    def load(self, model_path: Optional[str] = None) -> bool:
        """Load model weights into memory/device."""
        pass

    @abstractmethod
    def predict(self, audio_data: Any, sample_rate: int = 16000) -> Dict[str, Any]:
        """
        Perform inference on an audio buffer/file.
        Returns:
            {
                "synthetic_probability": float (0.0 - 1.0),
                "authenticity_score": float (0.0 - 1.0),
                "confidence": float (0.0 - 1.0),
                "is_synthetic": bool,
                "label": "REAL" | "SYNTHETIC" | "UNCERTAIN",
                "suspicious_segments": list of dicts,
                "latency_ms": float,
                "is_demo_mode": bool
            }
        """
        pass

    @abstractmethod
    def predict_chunk(self, chunk_data: Any, sample_rate: int = 16000) -> Dict[str, Any]:
        """Perform near-real-time chunk-based prediction."""
        pass

    @abstractmethod
    def health_check(self) -> Dict[str, Any]:
        """Check if model is loaded, healthy, and ready for inference."""
        pass

    @abstractmethod
    def metadata(self) -> Dict[str, Any]:
        """Return model metadata, architecture name, version, and training specs."""
        pass
