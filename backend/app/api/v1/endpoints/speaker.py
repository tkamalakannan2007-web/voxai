import os
import uuid
from typing import List, Dict
from fastapi import APIRouter, HTTPException
from app.schemas.speaker import VoiceProfileEnrollRequest, VoiceProfile, SpeakerVerifyRequest, SpeakerVerifyResponse
from app.api.v1.endpoints.audio import audio_store, UPLOAD_DIR
from ml.speaker_verifier import speaker_verifier
from ml.preprocessor import preprocessor

router = APIRouter(prefix="/speaker", tags=["speaker"])

@router.post("/enroll", response_model=VoiceProfile)
async def enroll_speaker(request: VoiceProfileEnrollRequest):
    """
    Enroll a new reference speaker voice profile.
    Extracts a 192-dimensional ECAPA-TDNN embedding vector from reference audio.
    """
    if request.audio_id not in audio_store:
        raise HTTPException(status_code=404, detail="Reference audio ID not found in active catalog.")

    meta = audio_store[request.audio_id]
    file_path = os.path.join(UPLOAD_DIR, meta.stored_filename)

    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Audio file missing from storage.")

    with open(file_path, "rb") as f:
        file_bytes = f.read()

    try:
        samples, sr, _ = preprocessor.load_and_preprocess(file_bytes)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to preprocess audio for enrollment: {str(e)}")

    speaker_id = str(uuid.uuid4())[:8]
    profile = speaker_verifier.enroll_speaker(
        speaker_id=speaker_id,
        name=request.name,
        role=request.role,
        samples=samples,
        sample_rate=sr
    )

    return VoiceProfile(
        speaker_id=profile["speaker_id"],
        name=profile["name"],
        role=profile["role"],
        sample_rate=profile["sample_rate"],
        enrolled_at=profile["enrolled_at"]
    )

@router.get("/profiles", response_model=List[VoiceProfile])
async def list_profiles():
    """List all enrolled reference speaker voice profiles."""
    profiles = []
    for spk_id, prof in speaker_verifier.enrolled_profiles.items():
        profiles.append(VoiceProfile(
            speaker_id=prof["speaker_id"],
            name=prof["name"],
            role=prof["role"],
            sample_rate=prof["sample_rate"],
            enrolled_at=prof["enrolled_at"]
        ))
    return profiles

@router.delete("/profiles/{speaker_id}")
async def delete_profile(speaker_id: str):
    """Remove an enrolled speaker voice profile."""
    if speaker_id not in speaker_verifier.enrolled_profiles:
        raise HTTPException(status_code=404, detail="Speaker profile not found.")

    del speaker_verifier.enrolled_profiles[speaker_id]
    return {"success": True, "message": f"Speaker profile {speaker_id} deleted successfully."}

@router.post("/verify", response_model=SpeakerVerifyResponse)
async def verify_speaker(request: SpeakerVerifyRequest):
    """
    Verify incoming audio recording against an enrolled speaker reference profile.
    Computes Cosine Similarity and returns MATCH / MISMATCH status.
    """
    if request.audio_id not in audio_store:
        raise HTTPException(status_code=404, detail="Audio ID not found in active catalog.")

    meta = audio_store[request.audio_id]
    file_path = os.path.join(UPLOAD_DIR, meta.stored_filename)

    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Audio binary file missing from storage.")

    with open(file_path, "rb") as f:
        file_bytes = f.read()

    try:
        samples, sr, _ = preprocessor.load_and_preprocess(file_bytes)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to preprocess audio for verification: {str(e)}")

    verification = speaker_verifier.verify_speaker(
        current_samples=samples,
        reference_speaker_id=request.reference_speaker_id,
        sample_rate=sr
    )

    return SpeakerVerifyResponse(
        status=verification["status"],
        speaker_id=verification["speaker_id"],
        speaker_name=verification["speaker_name"],
        speaker_role=verification.get("speaker_role"),
        similarity_score=verification["similarity_score"],
        match_status=verification["match_status"],
        is_match=verification["is_match"],
        confidence=verification["confidence"]
    )
