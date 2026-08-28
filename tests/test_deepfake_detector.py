import os
import sys
import numpy as np
import pytest

root_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, root_dir)
sys.path.insert(0, os.path.join(root_dir, "backend"))

from ml.deepfake_detector import deepfake_detector, Wav2Vec2DeepfakeDetector

def test_deepfake_detector_contract():
    detector = Wav2Vec2DeepfakeDetector()
    loaded = detector.load()
    assert loaded is True or detector.health_check()["status"] in ["OK", "MODEL_UNAVAILABLE"]

    meta = detector.metadata()
    assert "Wav2Vec2" in meta["architecture"]
    assert meta["sample_rate"] == 16000

def test_prediction_output_structure():
    # 4.0 seconds of 16kHz sine wave audio
    t = np.linspace(0, 4.0, 64000)
    audio_data = (0.5 * np.sin(2 * np.pi * 300 * t)).astype(np.float32)

    res = deepfake_detector.predict(audio_data, 16000, is_demo_mode=True)
    assert res["status"] == "SUCCESS"
    assert 0.0 <= res["synthetic_probability"] <= 1.0
    assert 0.0 <= res["authenticity_score"] <= 1.0
    assert res["label"] in ["REAL", "SYNTHETIC", "UNCERTAIN"]
    assert len(res["chunks"]) >= 2
    assert res["latency_ms"] > 0.0
