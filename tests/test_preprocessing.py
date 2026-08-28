import os
import sys
import numpy as np
import pytest

root_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, root_dir)
sys.path.insert(0, os.path.join(root_dir, "backend"))

from ml.preprocessor import preprocessor
from app.services.audio_validator import analyze_audio_quality

def test_audio_preprocessor_resampling_and_chunks():
    sample_path = os.path.join(root_dir, "data", "samples", "sample_speech_16k_mono.wav")
    assert os.path.exists(sample_path)

    with open(sample_path, "rb") as f:
        audio_bytes = f.read()

    samples, sr, duration = preprocessor.load_and_preprocess(audio_bytes)
    assert sr == 16000
    assert samples.ndim == 1
    assert duration > 3.0

    # Extract 3.0-second sliding chunks
    chunks = preprocessor.extract_chunks(samples)
    assert len(chunks) >= 2
    assert chunks[0]["chunk_index"] == 0
    assert len(chunks[0]["data"]) == 48000  # 3.0s * 16000Hz

def test_audio_quality_assessment():
    # Test normal signal
    t = np.linspace(0, 1.0, 16000)
    normal_signal = (0.5 * np.sin(2 * np.pi * 440 * t)).astype(np.float32)
    quality_normal = analyze_audio_quality(normal_signal, 16000)
    assert quality_normal.quality_rating == "GOOD"
    assert quality_normal.can_confidently_analyze is True

    # Test clipped signal
    clipped_signal = np.ones(16000, dtype=np.float32)
    quality_clipped = analyze_audio_quality(clipped_signal, 16000)
    assert quality_clipped.quality_rating == "POOR"
    assert quality_clipped.can_confidently_analyze is False
