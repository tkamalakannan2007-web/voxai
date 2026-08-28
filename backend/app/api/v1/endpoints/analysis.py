import os
import torch
from fastapi import APIRouter, HTTPException, Depends
from app.schemas.analysis import AnalysisRequest, AnalysisResponse, ModelStatusResponse
from app.api.v1.endpoints.audio import audio_store, UPLOAD_DIR
from ml.deepfake_detector import deepfake_detector
from ml.preprocessor import preprocessor

router = APIRouter(tags=["analysis"])

@router.post("/audio/analyze", response_model=AnalysisResponse)
async def analyze_audio(request: AnalysisRequest):
    """
    Execute Deepfake Detection Model inference on an uploaded audio file.
    Calculates synthetic probability, authenticity score, model confidence, and 3.0s chunk breakdown.
    """
    audio_id = request.audio_id

    # Check metadata store
    if audio_id not in audio_store:
        raise HTTPException(status_code=404, detail="Audio ID not found in active metadata catalog.")

    meta = audio_store[audio_id]
    file_path = os.path.join(UPLOAD_DIR, meta.stored_filename)

    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Audio binary file missing from storage.")

    # Read binary bytes and preprocess
    with open(file_path, "rb") as f:
        file_bytes = f.read()

    try:
        samples, sr, duration = preprocessor.load_and_preprocess(file_bytes)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to preprocess audio for inference: {str(e)}")

    # Run Deepfake Detector Inference
    prediction = deepfake_detector.predict(samples, sr, is_demo_mode=request.is_demo_mode)

    return AnalysisResponse(
        status=prediction["status"],
        audio_id=audio_id,
        original_filename=meta.original_filename,
        synthetic_probability=prediction["synthetic_probability"],
        authenticity_score=prediction["authenticity_score"],
        confidence=prediction["confidence"],
        label=prediction["label"],
        is_synthetic=prediction["is_synthetic"],
        chunks=prediction["chunks"],
        suspicious_segments=prediction["suspicious_segments"],
        latency_ms=prediction["latency_ms"],
        is_demo_mode=prediction["is_demo_mode"],
        error=prediction.get("error")
    )

@router.get("/model/status", response_model=ModelStatusResponse)
async def get_model_status():
    """Retrieve PyTorch Model loading status, architecture specs, and hardware device."""
    meta = deepfake_detector.metadata()
    health = deepfake_detector.health_check()
    return ModelStatusResponse(
        status=health["status"],
        architecture=meta["architecture"],
        device=meta["device"],
        is_loaded=health["is_loaded"],
        sample_rate=meta["sample_rate"],
        pytorch_version=torch.__version__
    )
