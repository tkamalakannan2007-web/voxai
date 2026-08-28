import os
import sys
import numpy as np
import pytest

root_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, root_dir)
sys.path.insert(0, os.path.join(root_dir, "backend"))

from ml.spectrogram import compute_spectrogram

def test_compute_spectrogram_dimensions():
    t = np.linspace(0, 3.0, 48000)
    samples = (0.5 * np.sin(2 * np.pi * 440 * t)).astype(np.float32)

    spec = compute_spectrogram(samples, sample_rate=16000)
    assert "frequencies" in spec
    assert "times" in spec
    assert "intensity" in spec
    assert len(spec["frequencies"]) > 0
    assert len(spec["intensity"]) > 0
    # Intensity values normalized to [0.0, 1.0]
    arr = np.array(spec["intensity"])
    assert np.min(arr) >= 0.0
    assert np.max(arr) <= 1.0
