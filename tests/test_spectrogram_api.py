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

def test_audio_spectrogram_endpoint():
    sample_path = os.path.join(root_dir, "data", "samples", "sample_speech_16k_mono.wav")
    assert os.path.exists(sample_path)

    # 1. Upload sample audio file
    with open(sample_path, "rb") as f:
        up_res = client.post(
            f"{settings.API_V1_STR}/audio/upload",
            files={"file": ("sample_speech_16k_mono.wav", f, "audio/wav")}
        )
    assert up_res.status_code == 200
    audio_id = up_res.json()["data"]["id"]

    # 2. Fetch STFT Spectrogram endpoint
    spec_res = client.get(f"{settings.API_V1_STR}/audio/{audio_id}/spectrogram")
    assert spec_res.status_code == 200
    spec_data = spec_res.json()

    assert "frequencies" in spec_data
    assert "times" in spec_data
    assert "intensity" in spec_data
    assert len(spec_data["frequencies"]) > 0
    assert len(spec_data["intensity"]) > 0
    assert spec_data["num_frames"] > 0
    assert spec_data["num_freq_bins"] > 0

def test_spectrogram_missing_audio_404():
    spec_res = client.get(f"{settings.API_V1_STR}/audio/non-existent-id/spectrogram")
    assert spec_res.status_code == 404
