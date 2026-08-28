import os
import math
import wave
import struct
import numpy as np
from typing import Tuple, Dict, Any
from fastapi import HTTPException
from app.config import settings
from app.schemas.audio import AudioQualityMetrics

# Supported Binary Magic Headers
WAV_HEADER = b'RIFF'
MP3_HEADERS = [b'ID3', b'\xff\xfb', b'\xff\xf3', b'\xff\xf2']

def sanitize_and_validate_filename(filename: str) -> str:
    """Sanitize filename using os.path.basename to prevent path traversal attacks."""
    if not filename or "\x00" in filename:
        raise HTTPException(status_code=400, detail="Invalid filename.")
    clean_name = os.path.basename(filename).strip()
    clean_name = clean_name.replace("..", "").replace("/", "").replace("\\", "")
    if not clean_name:
        clean_name = "sanitized_audio.wav"
    return clean_name

def validate_filename_and_size(filename: str, file_size: int, max_bytes: int = 50 * 1024 * 1024) -> str:
    """Validate max file size (50MB) and sanitize filename to prevent path traversal."""
    if file_size > max_bytes:
        raise HTTPException(status_code=413, detail=f"File size ({round(file_size/(1024*1024), 1)}MB) exceeds maximum limit of 50MB.")
    return sanitize_and_validate_filename(filename)

def inspect_magic_header(file_bytes: bytes) -> str:
    """Validate binary magic header to prevent file extension spoofing."""
    if len(file_bytes) < 12:
        raise HTTPException(status_code=400, detail="Audio file too small or corrupted.")
    
    header_start = file_bytes[:4]
    if header_start == WAV_HEADER and file_bytes[8:12] == b'WAVE':
        return "wav"
    
    for mp3_h in MP3_HEADERS:
        if file_bytes.startswith(mp3_h):
            return "mp3"
            
    # Check if header matches standard audio containers
    if header_start.startswith(b'OggS'):
        return "ogg"
        
    raise HTTPException(
        status_code=400, 
        detail="Unsupported audio format or headers. Only valid WAV, MP3, and OGG files are accepted."
    )

def analyze_audio_quality(samples: np.ndarray, sample_rate: int) -> AudioQualityMetrics:
    """
    Calculate audio quality metrics: RMS, Clipping ratio, Silence ratio, SNR estimate.
    Returns AudioQualityMetrics with rating (GOOD, FAIR, POOR).
    """
    if len(samples) == 0:
        return AudioQualityMetrics(
            rms=0.0,
            snr_db_estimate=0.0,
            clipping_ratio=1.0,
            silence_ratio=1.0,
            quality_rating="POOR",
            can_confidently_analyze=False,
            warning_message="Audio sample contains no data."
        )

    # 1. RMS (Root Mean Square) Amplitude
    rms = float(np.sqrt(np.mean(samples ** 2)))

    # 2. Clipping ratio (samples at peak threshold > 0.99)
    clipping_samples = np.sum(np.abs(samples) >= 0.99)
    clipping_ratio = float(clipping_samples / len(samples))

    # 3. Silence ratio (samples below -40dB threshold approx 0.01)
    silence_threshold = 0.01
    silent_samples = np.sum(np.abs(samples) < silence_threshold)
    silence_ratio = float(silent_samples / len(samples))

    # 4. Estimated SNR (Signal-to-Noise Ratio in dB)
    signal_power = rms ** 2
    noise_samples = samples[np.abs(samples) < silence_threshold]
    noise_power = float(np.mean(noise_samples ** 2)) if len(noise_samples) > 0 else 1e-6
    if noise_power <= 0:
        noise_power = 1e-6
    snr_db = float(10 * np.log10(max(signal_power / noise_power, 1e-3)))

    # 5. Determine Quality Rating
    rating = "GOOD"
    warning = None
    can_analyze = True

    if rms < 0.005:
        rating = "POOR"
        warning = "Audio volume is extremely low or silent."
        can_analyze = False
    elif clipping_ratio > 0.15:
        rating = "POOR"
        warning = "Severe audio clipping distortion detected."
        can_analyze = False
    elif silence_ratio > 0.85:
        rating = "FAIR"
        warning = "High proportion of silence detected in audio file."
    elif snr_db < 5.0:
        rating = "FAIR"
        warning = "Low Signal-to-Noise Ratio detected."

    return AudioQualityMetrics(
        rms=round(rms, 5),
        snr_db_estimate=round(snr_db, 2),
        clipping_ratio=round(clipping_ratio, 4),
        silence_ratio=round(silence_ratio, 4),
        quality_rating=rating,
        can_confidently_analyze=can_analyze,
        warning_message=warning
    )
