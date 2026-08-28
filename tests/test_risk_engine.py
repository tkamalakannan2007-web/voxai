import os
import sys
import pytest

root_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, root_dir)
sys.path.insert(0, os.path.join(root_dir, "backend"))

from app.services.risk_engine import risk_engine

def test_risk_engine_low_risk():
    res = risk_engine.evaluate(
        synthetic_probability=0.08,
        model_confidence=0.92,
        speaker_similarity=0.91,
        audio_quality_rating="GOOD"
    )
    assert res["risk_level"] == "LOW"
    assert "ALLOW" in res["recommended_action"]
    assert res["risk_score"] < 35.0
    assert len(res["reasons"]) >= 3

def test_risk_engine_critical_clone_attack():
    res = risk_engine.evaluate(
        synthetic_probability=0.92,
        model_confidence=0.96,
        speaker_similarity=0.21,
        audio_quality_rating="GOOD"
    )
    assert res["risk_level"] == "CRITICAL"
    assert "BLOCK" in res["recommended_action"]
    assert res["risk_score"] >= 85.0
    assert any("Penalty" in r for r in res["reasons"])
