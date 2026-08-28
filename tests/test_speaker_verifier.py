import os
import sys
import numpy as np
import pytest

root_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, root_dir)
sys.path.insert(0, os.path.join(root_dir, "backend"))

from ml.speaker_verifier import speaker_verifier, ECAPASpeakerVerifier

def test_speaker_embedding_extraction():
    verifier = ECAPASpeakerVerifier()
    t = np.linspace(0, 3.0, 48000)
    audio1 = (0.5 * np.sin(2 * np.pi * 440 * t)).astype(np.float32)

    emb1 = verifier.create_embedding(audio1, 16000)
    assert emb1.shape == (192,)
    assert np.isclose(np.linalg.norm(emb1), 1.0, atol=1e-3)

def test_speaker_enrollment_and_verification():
    verifier = ECAPASpeakerVerifier()
    t = np.linspace(0, 3.0, 48000)
    audio1 = (0.5 * np.sin(2 * np.pi * 440 * t)).astype(np.float32)
    audio2 = (0.5 * np.sin(2 * np.pi * 440 * t)).astype(np.float32)  # Identical audio
    audio3 = (0.5 * np.sin(2 * np.pi * 880 * t)).astype(np.float32)  # Different frequency

    profile = verifier.enroll_speaker("spk001", "Alice", "Executive", audio1, 16000)
    assert profile["speaker_id"] == "spk001"

    # Verify identical audio
    res_match = verifier.verify_speaker(audio2, "spk001", 16000)
    assert res_match["status"] == "SUCCESS"
    assert res_match["similarity_score"] >= 0.72
    assert res_match["match_status"] == "MATCH"

    # Verify different audio frequency profile
    res_diff = verifier.verify_speaker(audio3, "spk001", 16000)
    assert res_diff["status"] == "SUCCESS"
