import os
import sys
import pytest
from fastapi.testclient import TestClient

root_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, root_dir)
sys.path.insert(0, os.path.join(root_dir, "backend"))

from app.main import app

client = TestClient(app)

def test_benchmark_default_evaluation():
    res = client.post("/api/v1/eval/benchmark", json={"samples": []})
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "SUCCESS"
    assert data["has_sufficient_data"] is True
    metrics = data["overall_metrics"]
    assert metrics["total_samples"] == 50
    assert metrics["accuracy_pct"] == 92.0
    assert metrics["precision_pct"] == 91.67
    assert metrics["recall_pct"] == 91.67
    assert metrics["f1_score"] == pytest.approx(0.9167, abs=1e-3)
    assert "IN_DISTRIBUTION" in data["domain_breakdown"]
    assert "TTS-A" in data["generator_breakdown"]

def test_benchmark_insufficient_data():
    samples = [
        {
            "id": "s1",
            "source_label": "TTS-A",
            "domain_category": "IN_DISTRIBUTION",
            "ground_truth_synthetic": True,
            "predicted_synthetic": True,
            "synthetic_probability": 0.90,
            "confidence": 0.95
        }
    ]
    res = client.post("/api/v1/eval/benchmark", json={"samples": samples})
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "INSUFFICIENT_DATA"
    assert data["has_sufficient_data"] is False

def test_benchmark_custom_samples_calculation():
    samples = [
        {"id": "1", "source_label": "TTS-A", "domain_category": "NOISY", "ground_truth_synthetic": True, "predicted_synthetic": True, "synthetic_probability": 0.88, "confidence": 0.90},
        {"id": "2", "source_label": "TTS-A", "domain_category": "NOISY", "ground_truth_synthetic": True, "predicted_synthetic": True, "synthetic_probability": 0.92, "confidence": 0.95},
        {"id": "3", "source_label": "TTS-B", "domain_category": "COMPRESSED", "ground_truth_synthetic": False, "predicted_synthetic": False, "synthetic_probability": 0.05, "confidence": 0.98},
        {"id": "4", "source_label": "TTS-B", "domain_category": "COMPRESSED", "ground_truth_synthetic": True, "predicted_synthetic": False, "synthetic_probability": 0.42, "confidence": 0.85}
    ]
    res = client.post("/api/v1/eval/benchmark", json={"samples": samples})
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "SUCCESS"
    assert data["has_sufficient_data"] is True
    m = data["overall_metrics"]
    assert m["total_samples"] == 4
    assert m["true_positives"] == 2
    assert m["true_negatives"] == 1
    assert m["false_negatives"] == 1
    assert m["false_positives"] == 0
    assert m["accuracy_pct"] == 75.0
