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

def test_dashboard_stats_endpoint():
    res = client.get(f"{settings.API_V1_STR}/dashboard/stats")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ONLINE"
    assert "total_analyses" in data
    assert "high_risk_count" in data
    assert "medium_risk_count" in data
    assert "low_risk_count" in data
    assert "average_authenticity" in data
    assert len(data["risk_distribution"]) == 3
