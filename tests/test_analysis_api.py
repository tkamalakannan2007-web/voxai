import os
import sys
import pytest
from fastapi.testclient import TestClient

root_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, root_dir)
sys.path.insert(0, os.path.join(root_dir, "backend"))

from app.main import app
from app.config import settings

client = TestClient(app)

def test_model_status_endpoint():
    res = client.get(f"{settings.API_V1_STR}/model/status")
    assert res.status_code == 200
    data = res.json()
    assert "architecture" in data
    assert data["sample_rate"] == 16000

def test_analyze_audio_endpoint():
    sample_path = os.path.join(root_dir, "data", "samples", "sample_speech_16k_mono.wav")
    assert os.path.exists(sample_path)

    # 1. Upload audio
    with open(sample_path, "rb") as f:
        up_res = client.post(
            f"{settings.API_V1_STR}/audio/upload",
            files={"file": ("sample_speech_16k_mono.wav", f, "audio/wav")}
        )
    assert up_res.status_code == 200
    audio_id = up_res.json()["data"]["id"]

    # 2. Run Analyze
    an_res = client.post(
        f"{settings.API_V1_STR}/audio/analyze",
        json={"audio_id": audio_id, "is_demo_mode": True}
    )
    assert an_res.status_code == 200
    res_data = an_res.json()
    assert res_data["status"] == "SUCCESS"
    assert res_data["audio_id"] == audio_id
    assert res_data["synthetic_probability"] is not None
    assert res_data["authenticity_score"] is not None
    assert res_data["label"] in ["REAL", "SYNTHETIC", "UNCERTAIN"]
    assert len(res_data["chunks"]) >= 1
