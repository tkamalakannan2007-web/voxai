import base64
import json
import numpy as np
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from ml.preprocessor import preprocessor
from ml.deepfake_detector import deepfake_detector
from app.services.risk_engine import risk_engine

router = APIRouter(tags=["stream"])

@router.websocket("/analyze")
@router.websocket("/ws/analyze")
async def websocket_stream_analyze(websocket: WebSocket):
    """
    WebSocket endpoint for near-real-time live audio stream chunk analysis.
    Maintains a sliding 3.0s window buffer and emits rolling authenticity updates.
    """
    await websocket.accept()

    buffer_samples = np.array([], dtype=np.float32)
    target_sr = 16000
    chunk_samples = int(3.0 * target_sr)  # 48,000 samples for 3.0s window
    sequence = 0
    rolling_authenticity = 0.90
    is_demo_mode = True

    try:
        while True:
            message = await websocket.receive()
            chunk_bytes = None
            client_seq = sequence

            client_sr = 16000
            audio_format = "float32"

            # Process JSON Text Frames
            if "text" in message and message["text"]:
                try:
                    payload = json.loads(message["text"])

                    # Command frames
                    if "command" in payload:
                        cmd = payload.get("command")
                        if cmd == "reset":
                            buffer_samples = np.array([], dtype=np.float32)
                            sequence = 0
                            rolling_authenticity = 0.90
                            await websocket.send_json({"type": "status", "status": "RESET", "message": "Buffer reset successfully."})
                            continue
                        elif cmd == "set_mode":
                            is_demo_mode = payload.get("is_demo_mode", True)
                            await websocket.send_json({"type": "status", "status": "MODE_SET", "is_demo_mode": is_demo_mode})
                            continue

                    # Audio Chunk JSON Frames
                    if payload.get("type") == "audio_chunk" or "data" in payload:
                        client_seq = payload.get("sequence", sequence)
                        client_sr = payload.get("sample_rate", 16000)
                        audio_format = payload.get("format", "float32")
                        base64_data = payload.get("data")
                        if base64_data:
                            chunk_bytes = base64.b64decode(base64_data)
                except Exception as e:
                    await websocket.send_json({"type": "error", "error": f"Invalid JSON payload: {str(e)}"})
                    continue

            # Process Binary Byte Frames
            elif "bytes" in message and message["bytes"]:
                chunk_bytes = message["bytes"]

            if chunk_bytes is None:
                continue

            # Model Check: If model unavailable and not demo mode -> Return error
            if not deepfake_detector.is_loaded and not is_demo_mode:
                await websocket.send_json({
                    "type": "error",
                    "status": "MODEL_NOT_AVAILABLE",
                    "error": "PyTorch model weights are not loaded. Set MODEL_PATH or enable Demo Mode."
                })
                continue

            # Decode audio bytes into float32 samples
            try:
                if audio_format == "float32" and len(chunk_bytes) % 4 == 0:
                    samples = np.frombuffer(chunk_bytes, dtype=np.float32)
                elif audio_format == "int16" or len(chunk_bytes) % 2 == 0:
                    raw_pcm = np.frombuffer(chunk_bytes, dtype=np.int16)
                    samples = raw_pcm.astype(np.float32) / 32768.0
                else:
                    samples, client_sr, _ = preprocessor.load_and_preprocess(chunk_bytes)
            except Exception:
                try:
                    samples, client_sr, _ = preprocessor.load_and_preprocess(chunk_bytes)
                except Exception:
                    samples = np.zeros(1600, dtype=np.float32)

            # Resample incoming chunk to 16,000 Hz if client sample rate is different
            if client_sr != target_sr and len(samples) > 0:
                samples = preprocessor._resample(samples, client_sr, target_sr)

            buffer_samples = np.concatenate((buffer_samples, samples))

            # Maintain buffer size limit (6.0 seconds max)
            max_buffer = 6 * target_sr
            if len(buffer_samples) > max_buffer:
                buffer_samples = buffer_samples[-max_buffer:]

            # Execute Sliding Window Inference when sufficient samples exist
            if len(buffer_samples) >= target_sr:
                # Emit processing status frame
                await websocket.send_json({"type": "processing", "sequence": client_seq})

                window_data = buffer_samples[-chunk_samples:] if len(buffer_samples) >= chunk_samples else np.pad(buffer_samples, (0, chunk_samples - len(buffer_samples)))

                pred = deepfake_detector.predict_chunk(window_data, target_sr, is_demo_mode=is_demo_mode)
                synth_prob = pred["synthetic_probability"]
                auth_score = pred["authenticity_score"]
                confidence = pred["confidence"]

                # Weighted exponential moving average for rolling authenticity score (Requirement 10.4)
                rolling_authenticity = round(0.70 * auth_score + 0.30 * rolling_authenticity, 4)
                rolling_synth_prob = round(1.0 - rolling_authenticity, 4)

                # Format timestamp string (e.g. 00:03 - 00:06)
                start_sec = sequence * 1.0
                end_sec = start_sec + 3.0
                mins_start, secs_start = divmod(int(start_sec), 60)
                mins_end, secs_end = divmod(int(end_sec), 60)
                timestamp_str = f"{mins_start:02d}:{secs_start:02d} – {mins_end:02d}:{secs_end:02d}"

                # Risk Engine Evaluation
                risk_eval = risk_engine.evaluate(
                    synthetic_probability=rolling_synth_prob,
                    model_confidence=confidence,
                    speaker_similarity=None,
                    audio_quality_rating="GOOD",
                    is_demo_mode=is_demo_mode
                )

                response_data = {
                    "type": "prediction",
                    "status": "SUCCESS",
                    "sequence": client_seq,
                    "chunk_index": sequence,
                    "synthetic_probability": synth_prob,
                    "authenticity_score": auth_score,
                    "rolling_authenticity_score": round(rolling_authenticity * 100, 1),
                    "confidence": confidence,
                    "timestamp": timestamp_str,
                    "risk_level": risk_eval["risk_level"],
                    "risk_score": risk_eval["risk_score"],
                    "recommended_action": risk_eval["recommended_action"],
                    "is_suspicious": synth_prob > 0.50
                }

                sequence += 1
                await websocket.send_json(response_data)

    except WebSocketDisconnect:
        pass
    except Exception as e:
        try:
            await websocket.send_json({"type": "error", "error": str(e)})
            await websocket.close()
        except Exception:
            pass
