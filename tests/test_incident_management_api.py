import os
import sys
import pytest
from fastapi.testclient import TestClient

root_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, root_dir)
sys.path.insert(0, os.path.join(root_dir, "backend"))

from app.main import app

client = TestClient(app)

def test_incident_lifecycle_crud():
    # 1. Create incident via POST /incidents
    payload = {
        "risk_level": "CRITICAL",
        "synthetic_probability": 0.952,
        "speaker_similarity": 0.15,
        "confidence": 0.98,
        "source": "LIVE_STREAM",
        "audio_reference": "live_stream_chunk_004.wav",
        "reasons": ["Vocoder phase anomaly detected"],
        "recommended_action": "BLOCK_IMPERSONATOR"
    }

    create_res = client.post("/api/v1/incidents", json=payload)
    assert create_res.status_code == 201
    inc_data = create_res.json()
    inc_id = inc_data["id"]
    assert inc_data["status"] == "OPEN"

    # 2. Get incident by ID via GET /incidents/{id}
    get_res = client.get(f"/api/v1/incidents/{inc_id}")
    assert get_res.status_code == 200
    assert get_res.json()["id"] == inc_id
    assert get_res.json()["synthetic_probability"] == 0.952

    # 3. Patch status to UNDER_REVIEW
    patch1 = client.patch(f"/api/v1/incidents/{inc_id}", json={"status": "UNDER_REVIEW"})
    assert patch1.status_code == 200
    assert patch1.json()["status"] == "UNDER_REVIEW"

    # 4. Patch status to BLOCKED
    patch2 = client.patch(f"/api/v1/incidents/{inc_id}", json={"status": "BLOCKED"})
    assert patch2.status_code == 200
    assert patch2.json()["status"] == "BLOCKED"

    # 5. Delete incident via DELETE /incidents/{id}
    del_res = client.delete(f"/api/v1/incidents/{inc_id}")
    assert del_res.status_code == 200

    # 6. Verify 404 on deleted ID
    get_del = client.get(f"/api/v1/incidents/{inc_id}")
    assert get_del.status_code == 404
