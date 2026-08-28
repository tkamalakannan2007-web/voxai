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

def test_risk_evaluate_api_endpoint():
    res = client.post(
        f"{settings.API_V1_STR}/risk/evaluate",
        json={
            "synthetic_probability": 0.88,
            "model_confidence": 0.94,
            "speaker_similarity": 0.32,
            "audio_quality_rating": "GOOD",
            "is_demo_mode": True
        }
    )
    assert res.status_code == 200
    data = res.json()
    assert data["risk_level"] in ["HIGH", "CRITICAL"]
    assert 0.0 <= data["risk_score"] <= 100.0
    assert len(data["reasons"]) >= 3
