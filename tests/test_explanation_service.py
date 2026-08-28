import os
import sys
import asyncio
import pytest
from fastapi.testclient import TestClient

root_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, root_dir)
sys.path.insert(0, os.path.join(root_dir, "backend"))

from app.main import app
from app.services.explanation_service import explanation_service

client = TestClient(app)

def test_deterministic_fallback_explanation_high_risk():
    result = asyncio.run(explanation_service.explain_risk(
        synthetic_probability=0.88,
        speaker_similarity=0.22,
        confidence=0.94,
        risk_level="HIGH",
        audio_quality="GOOD",
        reasons=["Spectral phase anomaly", "Low speaker match"]
    ))

    assert result["llm_used"] is False
    assert result["provider"] == "LOCAL_DETERMINISTIC_FALLBACK"
    explanation = result["explanation"]
    assert explanation.startswith("Based on the model results")
    assert "88.0%" in explanation
    assert "22.0%" in explanation

def test_deterministic_fallback_explanation_low_risk():
    result = asyncio.run(explanation_service.explain_risk(
        synthetic_probability=0.08,
        speaker_similarity=0.95,
        confidence=0.97,
        risk_level="LOW",
        audio_quality="GOOD",
        reasons=[]
    ))

    assert result["llm_used"] is False
    explanation = result["explanation"]
    assert explanation.startswith("Based on the model results")
    assert "8.0%" in explanation

def test_risk_explain_endpoint():
    payload = {
        "synthetic_probability": 0.895,
        "speaker_similarity": 0.24,
        "confidence": 0.95,
        "risk_level": "HIGH",
        "audio_quality": "GOOD",
        "reasons": ["Frame anomaly detected"]
    }
    res = client.post("/api/v1/risk/explain", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert "explanation" in data
    assert "llm_used" in data
    assert "provider" in data
    assert data["explanation"].startswith("Based on the model results")
