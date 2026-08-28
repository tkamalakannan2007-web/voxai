import os
import sys
import pytest
from fastapi.testclient import TestClient

root_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, root_dir)
sys.path.insert(0, os.path.join(root_dir, "backend"))

from app.main import app

client = TestClient(app)

def test_create_incident_endpoint():
    payload = {
        "risk_level": "HIGH",
        "synthetic_probability": 0.895,
        "speaker_similarity": 0.22,
        "confidence": 0.942,
        "source": "SIMULATED_CALL",
        "audio_reference": "cloned_executive_voice.wav",
        "reasons": [
            "Deepfake Detector identified frame spectral anomalies",
            "Low speaker verification similarity score"
        ],
        "recommended_action": "BLOCK_IMPERSONATOR_AND_CHALLENGE_IDENTITY"
    }

    # 1. Create incident in DB
    res = client.post("/api/v1/incidents", json=payload)
    assert res.status_code == 201
    data = res.json()
    assert "id" in data
    assert data["status"] == "OPEN"
    assert data["risk_level"] == "HIGH"
    assert data["synthetic_probability"] == 0.895
    assert len(data["reasons"]) == 2
    incident_id = data["id"]

    # 2. Retrieve created incident via GET /incidents
    get_res = client.get("/api/v1/incidents")
    assert get_res.status_code == 200
    incidents = get_res.json()
    found = [i for i in incidents if i["id"] == incident_id]
    assert len(found) == 1
    assert found[0]["source"] == "SIMULATED_CALL"

    # 3. Update status via PATCH /incidents/{id}
    patch_res = client.patch(f"/api/v1/incidents/{incident_id}", json={"status": "UNDER_REVIEW"})
    assert patch_res.status_code == 200
    assert patch_res.json()["status"] == "UNDER_REVIEW"
