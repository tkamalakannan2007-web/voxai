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

def test_upload_valid_wav():
    sample_path = os.path.join(root_dir, "data", "samples", "sample_speech_16k_mono.wav")
    assert os.path.exists(sample_path), "Sample WAV file missing"

    with open(sample_path, "rb") as f:
        response = client.post(
            f"{settings.API_V1_STR}/audio/upload",
            files={"file": ("sample_speech_16k_mono.wav", f, "audio/wav")}
        )

    assert response.status_code == 200
    json_data = response.json()
    assert json_data["success"] is True
    data = json_data["data"]
    assert data["format"] == "WAV"
    assert data["sample_rate"] == 16000
    assert data["channels"] == 1
    assert data["quality"]["can_confidently_analyze"] is True
    assert data["quality"]["quality_rating"] in ["GOOD", "FAIR"]

    # Test file retrieval
    audio_id = data["id"]
    get_res = client.get(f"{settings.API_V1_STR}/audio/{audio_id}")
    assert get_res.status_code == 200
    assert get_res.headers["content-type"].startswith("audio/wav")

    # Test file deletion
    del_res = client.delete(f"{settings.API_V1_STR}/audio/{audio_id}")
    assert del_res.status_code == 200
    assert del_res.json()["success"] is True

def test_upload_invalid_header_rejection():
    # Attempt upload of plain text masquerading as audio/wav
    fake_bytes = b"This is a text file not an audio file"
    response = client.post(
        f"{settings.API_V1_STR}/audio/upload",
        files={"file": ("fake.wav", fake_bytes, "audio/wav")}
    )
    assert response.status_code == 400
    assert "Unsupported audio format" in response.json()["detail"]
