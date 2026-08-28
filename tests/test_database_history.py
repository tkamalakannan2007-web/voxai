import os
import sys
import pytest
from fastapi.testclient import TestClient

root_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, root_dir)
sys.path.insert(0, os.path.join(root_dir, "backend"))

from app.main import app
from app.config import settings
from app.db.init_db import init_db

client = TestClient(app)

@pytest.fixture(autouse=True)
def setup_database():
    init_db()

def test_list_analyses_endpoint():
    res = client.get(f"{settings.API_V1_STR}/analyses")
    assert res.status_code == 200
    records = res.json()
    assert len(records) >= 1
    assert "original_filename" in records[0]

def test_filter_analyses_by_risk():
    res = client.get(f"{settings.API_V1_STR}/analyses?risk_level=CRITICAL")
    assert res.status_code == 200
    records = res.json()
    assert all(r["risk_level"] == "CRITICAL" for r in records)

def test_incidents_list_and_patch_status():
    inc_res = client.get(f"{settings.API_V1_STR}/incidents")
    assert inc_res.status_code == 200
    incidents = inc_res.json()
    assert len(incidents) >= 1
    inc_id = incidents[0]["id"]

    # Patch status to UNDER_REVIEW
    patch_res = client.patch(
        f"{settings.API_V1_STR}/incidents/{inc_id}",
        json={"status": "UNDER_REVIEW"}
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["status"] == "UNDER_REVIEW"
