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

def test_speaker_enrollment_and_verification_api():
    sample_path = os.path.join(root_dir, "data", "samples", "sample_speech_16k_mono.wav")
    assert os.path.exists(sample_path)

    # 1. Upload audio
    with open(sample_path, "rb") as f:
        up_res = client.post(
            f"{settings.API_V1_STR}/audio/upload",
            files={"file": ("sample_speech_16k_mono.wav", f, "audio/wav")}
        )
    assert up_res.status_code == 200
    audio_id = up_res.json()["data"]["id"]

    # 2. Enroll Speaker
    enroll_res = client.post(
        f"{settings.API_V1_STR}/speaker/enroll",
        json={"name": "Dr. Sarah Chen", "role": "Chief Financial Officer", "audio_id": audio_id}
    )
    assert enroll_res.status_code == 200
    prof = enroll_res.json()
    speaker_id = prof["speaker_id"]
    assert prof["name"] == "Dr. Sarah Chen"

    # 3. List Profiles
    list_res = client.get(f"{settings.API_V1_STR}/speaker/profiles")
    assert list_res.status_code == 200
    assert len(list_res.json()) >= 1

    # 4. Verify Speaker
    verify_res = client.post(
        f"{settings.API_V1_STR}/speaker/verify",
        json={"audio_id": audio_id, "reference_speaker_id": speaker_id}
    )
    assert verify_res.status_code == 200
    v_data = verify_res.json()
    assert v_data["status"] == "SUCCESS"
    assert v_data["match_status"] in ["MATCH", "MISMATCH"]
    assert 0.0 <= v_data["similarity_score"] <= 1.0

    # 5. Delete Profile
    del_res = client.delete(f"{settings.API_V1_STR}/speaker/profiles/{speaker_id}")
    assert del_res.status_code == 200
