import io
import wave
import struct
import numpy as np
from typing import Dict, Any, List, Tuple
from ml.config import ml_config

class AudioPreprocessor:
    """
    Standardized Audio Preprocessor for VoxShield AI.
    Converts arbitrary incoming audio (WAV, MP3, live web chunks) into
    16kHz mono float32 normalized tensors and sliding window chunks.
    """

    def __init__(self, target_sample_rate: int = 16000):
        self.target_sample_rate = target_sample_rate
        self.chunk_samples = int(ml_config.chunk_seconds * target_sample_rate)
        self.stride_samples = int(ml_config.sliding_window_seconds * target_sample_rate)

    def load_and_preprocess(self, file_path_or_bytes: Any) -> Tuple[np.ndarray, int, float]:
        """
        Loads audio, converts to mono float32 numpy array, resamples to target_sample_rate (16kHz).
        Returns: (normalized_samples_array, target_sample_rate, duration_seconds)
        """
        samples, orig_sr = self._decode_audio(file_path_or_bytes)

        # Convert to mono if multi-channel
        if samples.ndim > 1:
            samples = np.mean(samples, axis=1)

        # Ensure float32 normalized to [-1.0, 1.0]
        if samples.dtype == np.int16:
            samples = samples.astype(np.float32) / 32768.0
        elif samples.dtype == np.int32:
            samples = samples.astype(np.float32) / 2147483648.0
        else:
            samples = samples.astype(np.float32)
            max_val = np.max(np.abs(samples))
            if max_val > 1.0:
                samples = samples / max_val

        # Resample if sample rate doesn't match 16kHz
        if orig_sr != self.target_sample_rate:
            samples = self._resample(samples, orig_sr, self.target_sample_rate)

        # Amplitude peak normalization
        peak = np.max(np.abs(samples))
        if peak > 0:
            samples = samples / peak * 0.95

        duration = float(len(samples) / self.target_sample_rate)
        return samples, self.target_sample_rate, duration

    def _decode_audio(self, source: Any) -> Tuple[np.ndarray, int]:
        """Attempt decoding with soundfile, wave, or librosa fallback."""
        try:
            import soundfile as sf
            if isinstance(source, bytes):
                source = io.BytesIO(source)
            data, sr = sf.read(source, dtype='float32')
            return data, sr
        except Exception:
            pass

        # Fallback to standard python wave if WAV
        try:
            if isinstance(source, bytes):
                buf = io.BytesIO(source)
            elif isinstance(source, io.BytesIO):
                buf = source
                buf.seek(0)
            else:
                buf = open(source, 'rb')

            with wave.open(buf, 'rb') as wf:
                n_channels = wf.getnchannels()
                sampwidth = wf.getsampwidth()
                sr = wf.getframerate()
                n_frames = wf.getnframes()
                raw_bytes = wf.readframes(n_frames)

                if sampwidth == 2:
                    dtype = np.int16
                elif sampwidth == 4:
                    dtype = np.int32
                else:
                    dtype = np.int16

                audio_arr = np.frombuffer(raw_bytes, dtype=dtype)
                if n_channels > 1:
                    audio_arr = audio_arr.reshape(-1, n_channels)
                return audio_arr, sr
        except Exception as e:
            raise ValueError(f"Failed to decode audio file: {str(e)}")

    def _resample(self, samples: np.ndarray, orig_sr: int, target_sr: int) -> np.ndarray:
        """Linear interpolation resampling to avoid heavy external binary dependencies."""
        if orig_sr == target_sr or len(samples) <= 1 or orig_sr <= 0 or target_sr <= 0:
            return samples.astype(np.float32)
        duration = len(samples) / float(orig_sr)
        target_length = max(1, int(round(duration * target_sr)))
        orig_indices = np.linspace(0, len(samples) - 1, num=len(samples))
        target_indices = np.linspace(0, len(samples) - 1, num=target_length)
        resampled = np.interp(target_indices, orig_indices, samples)
        return resampled.astype(np.float32)

    def extract_chunks(self, samples: np.ndarray) -> List[Dict[str, Any]]:
        """
        Split normalized 16kHz audio array into sliding window chunks.
        Default chunk: 3.0 seconds (48,000 samples at 16kHz) with 1.0s stride.
        """
        chunks = []
        total_samples = len(samples)
        
        if total_samples < self.chunk_samples:
            # Pad short audio to minimum chunk length
            padded = np.pad(samples, (0, self.chunk_samples - total_samples), mode='constant')
            chunks.append({
                "chunk_index": 0,
                "start_sec": 0.0,
                "end_sec": ml_config.chunk_seconds,
                "data": padded,
                "is_padded": True
            })
            return chunks

        start_idx = 0
        idx = 0
        while start_idx + self.chunk_samples <= total_samples:
            end_idx = start_idx + self.chunk_samples
            chunk_data = samples[start_idx:end_idx]
            start_sec = round(start_idx / self.target_sample_rate, 2)
            end_sec = round(end_idx / self.target_sample_rate, 2)
            
            chunks.append({
                "chunk_index": idx,
                "start_sec": start_sec,
                "end_sec": end_sec,
                "data": chunk_data,
                "is_padded": False
            })

            start_idx += self.stride_samples
            idx += 1

        return chunks

preprocessor = AudioPreprocessor()
