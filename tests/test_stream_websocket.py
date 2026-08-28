import os
import sys
import json
import base64
import numpy as np
import pytest
from fastapi.testclient import TestClient

root_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, root_dir)
sys.path.insert(0, os.path.join(root_dir, "backend"))

from app.main import app

client = TestClient(app)

def test_websocket_reset_command():
    with client.websocket_connect("/ws/analyze") as websocket:
        websocket.send_json({"command": "reset"})
        data = websocket.receive_json()
        assert data["type"] == "status"
        assert data["status"] == "RESET"

def test_websocket_set_mode_command():
    with client.websocket_connect("/ws/analyze") as websocket:
        websocket.send_json({"command": "set_mode", "is_demo_mode": True})
        data = websocket.receive_json()
        assert data["type"] == "status"
        assert data["status"] == "MODE_SET"
        assert data["is_demo_mode"] is True

def test_websocket_audio_chunk_transmission():
    # Create 1.0 second 16kHz sine wave audio chunk
    t = np.linspace(0, 1.0, 16000)
    pcm = (0.5 * np.sin(2 * np.pi * 440 * t) * 32767).astype(np.int16)
    pcm_bytes = pcm.tobytes()
    b64_str = base64.b64encode(pcm_bytes).decode("utf-8")

    with client.websocket_connect("/ws/analyze") as websocket:
        websocket.send_json({
            "type": "audio_chunk",
            "sequence": 1,
            "data": b64_str
        })

        # Receive processing frame
        proc_data = websocket.receive_json()
        assert proc_data["type"] == "processing"

        # Receive prediction frame
        pred_data = websocket.receive_json()
        assert pred_data["type"] == "prediction"
        assert pred_data["status"] == "SUCCESS"
        assert "synthetic_probability" in pred_data
        assert "rolling_authenticity_score" in pred_data
        assert "timestamp" in pred_data
        assert "risk_level" in pred_data
