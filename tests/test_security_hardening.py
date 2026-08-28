import os
import sys
import pytest
from fastapi.testclient import TestClient

root_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, root_dir)
sys.path.insert(0, os.path.join(root_dir, "backend"))

from app.main import app
from app.services.audio_validator import sanitize_and_validate_filename, validate_filename_and_size

client = TestClient(app)

def test_security_response_headers():
    res = client.get("/")
    assert res.status_code == 200
    assert res.headers.get("x-content-type-options") == "nosniff"
    assert res.headers.get("x-frame-options") == "DENY"
    assert res.headers.get("x-xss-protection") == "1; mode=block"
    assert "default-src 'self'" in res.headers.get("content-security-policy", "")

def test_path_traversal_sanitization():
    bad_filenames = [
        "../../../etc/passwd",
        "..\\..\\..\\windows\\system32\\cmd.exe",
        "../../uploads/secret.wav",
        "normal_audio.wav"
    ]

    for fname in bad_filenames:
        clean = sanitize_and_validate_filename(fname)
        assert "/" not in clean
        assert "\\" not in clean
        assert ".." not in clean

def test_max_file_size_validation():
    # File smaller than 50MB
    valid_name = validate_filename_and_size("test.wav", 10 * 1024 * 1024)
    assert valid_name == "test.wav"

    # File exceeding 50MB
    with pytest.raises(Exception) as exc_info:
        validate_filename_and_size("large.wav", 60 * 1024 * 1024)
    assert "50MB" in str(exc_info.value)

def test_rate_limiter_threshold():
    # Make requests up to limit
    payload = {
        "risk_level": "LOW",
        "synthetic_probability": 0.05,
        "confidence": 0.90,
        "source": "SIMULATED_CALL",
        "audio_reference": "rate_test.wav",
        "reasons": []
    }

    # Execute 65 rapid POST requests to trigger HTTP 429
    got_429 = False
    for i in range(65):
        res = client.post("/api/v1/incidents", json=payload)
        if res.status_code == 429:
            got_429 = True
            assert "Rate limit exceeded" in res.json()["detail"]
            break

    # Reset rate limiter history after test so other test suites pass
    from app.middleware.rate_limiter import RateLimiterMiddleware
    RateLimiterMiddleware.reset_all()

    assert got_429 is True
