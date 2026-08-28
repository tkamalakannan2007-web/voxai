import os
import uuid
from datetime import datetime
from typing import Dict, List
from fastapi import APIRouter, UploadFile, File, HTTPException, BackgroundTasks
from fastapi.responses import FileResponse

from app.config import settings
from app.schemas.audio import AudioUploadResponse, AudioMetadata, AudioQualityMetrics
from app.services.audio_validator import inspect_magic_header, analyze_audio_quality, sanitize_and_validate_filename
from ml.preprocessor import preprocessor
from ml.spectrogram import compute_spectrogram

router = APIRouter(prefix="/audio", tags=["audio"])

# In-memory store for audio metadata (to be mirrored in DB session)
audio_store: Dict[str, AudioMetadata] = {}

UPLOAD_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../../../uploads"))
os.makedirs(UPLOAD_DIR, exist_ok=True)

@router.post("/upload", response_model=AudioUploadResponse)
async def upload_audio(file: UploadFile = File(...)):
    """
    Upload and validate an audio file (WAV, MP3, OGG).
    Enforces header inspection, duration checks, size limits, quality scoring, and path traversal sanitization.
    """
    if not file.filename:
        raise HTTPException(status_code=400, detail="Uploaded file must have a valid filename.")

    # Sanitize filename to prevent path traversal attacks
    clean_filename = sanitize_and_validate_filename(file.filename)

    # Read binary bytes
    file_bytes = await file.read()
    file_size = len(file_bytes)

    # Check maximum file size
    max_bytes = settings.MAX_UPLOAD_MB * 1024 * 1024
    if file_size > max_bytes:
        raise HTTPException(
            status_code=400,
            detail=f"File size ({round(file_size / (1024*1024), 2)}MB) exceeds limit of {settings.MAX_UPLOAD_MB}MB."
        )

    # Inspect magic header bytes
    detected_format = inspect_magic_header(file_bytes)

    # Preprocess audio (decode, mono conversion, 16kHz resampling)
    try:
        samples, sr, duration = preprocessor.load_and_preprocess(file_bytes)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to process audio file: {str(e)}")

    # Enforce duration bounds
    if duration < settings.MIN_AUDIO_SECONDS:
        raise HTTPException(
            status_code=400,
            detail=f"Audio duration ({round(duration, 2)}s) is shorter than minimum limit of {settings.MIN_AUDIO_SECONDS}s."
        )
    if duration > settings.MAX_AUDIO_SECONDS:
        raise HTTPException(
            status_code=400,
            detail=f"Audio duration ({round(duration, 2)}s) exceeds maximum limit of {settings.MAX_AUDIO_SECONDS}s."
        )

    # Analyze audio quality
    quality_metrics = analyze_audio_quality(samples, sr)

    # Save to uploads directory
    audio_id = str(uuid.uuid4())
    stored_filename = f"{audio_id}.{detected_format}"
    file_path = os.path.join(UPLOAD_DIR, stored_filename)

    with open(file_path, "wb") as f:
        f.write(file_bytes)

    metadata = AudioMetadata(
        id=audio_id,
        original_filename=file.filename,
        stored_filename=stored_filename,
        file_size_bytes=file_size,
        format=detected_format.upper(),
        duration_seconds=round(duration, 2),
        sample_rate=sr,
        channels=1,
        audio_url=f"{settings.API_V1_STR}/audio/{audio_id}",
        quality=quality_metrics,
        created_at=datetime.utcnow().isoformat()
    )

    audio_store[audio_id] = metadata

    return AudioUploadResponse(
        success=True,
        message="Audio file uploaded and preprocessed successfully.",
        data=metadata
    )

@router.get("/{audio_id}")
async def get_audio_file(audio_id: str):
    """Retrieve and stream uploaded audio file by ID."""
    if audio_id not in audio_store:
        raise HTTPException(status_code=404, detail="Audio file not found.")

    meta = audio_store[audio_id]
    file_path = os.path.join(UPLOAD_DIR, meta.stored_filename)

    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Audio file missing from storage.")

    media_type = f"audio/{meta.format.lower()}"
    return FileResponse(file_path, media_type=media_type, filename=meta.original_filename)

@router.delete("/{audio_id}")
async def delete_audio_file(audio_id: str):
    """Delete an uploaded audio file from storage and metadata catalog."""
    if audio_id not in audio_store:
        raise HTTPException(status_code=404, detail="Audio file not found.")

    meta = audio_store[audio_id]
    file_path = os.path.join(UPLOAD_DIR, meta.stored_filename)

    if os.path.exists(file_path):
        os.remove(file_path)

    del audio_store[audio_id]
    return {"success": True, "message": f"Audio file {audio_id} deleted successfully."}

@router.get("", response_model=List[AudioMetadata])
async def list_audio_files():
    """List all currently active uploaded audio files."""
    return list(audio_store.values())

@router.get("/{audio_id}/spectrogram")
async def get_audio_spectrogram(audio_id: str):
    """Compute and return STFT log-magnitude spectrogram matrix for an uploaded audio file."""
    if audio_id not in audio_store:
        raise HTTPException(status_code=404, detail="Audio file not found in active metadata catalog.")

    meta = audio_store[audio_id]
    file_path = os.path.join(UPLOAD_DIR, meta.stored_filename)

    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Audio file missing from disk storage.")

    try:
        with open(file_path, "rb") as f:
            file_bytes = f.read()
        samples, sr, duration = preprocessor.load_and_preprocess(file_bytes)
        spectrogram_data = compute_spectrogram(samples, sample_rate=sr)
        return spectrogram_data
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate spectrogram: {str(e)}")
