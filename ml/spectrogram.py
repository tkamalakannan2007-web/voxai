import numpy as np
from scipy import signal
from typing import Dict, Any, List

def compute_spectrogram(
    samples: np.ndarray,
    sample_rate: int = 16000,
    n_fft: int = 512,
    hop_length: int = 160
) -> Dict[str, Any]:
    """
    Compute STFT Log-Magnitude Spectrogram for 16kHz audio samples.
    Returns frequency bins (Hz), time frames (seconds), and normalized 2D intensity matrix [0.0 - 1.0].
    """
    if len(samples) < n_fft:
        # Pad short audio
        samples = np.pad(samples, (0, n_fft - len(samples)))

    # Compute STFT using scipy.signal
    freqs, times, Zxx = signal.stft(
        samples,
        fs=sample_rate,
        window='hann',
        nperseg=n_fft,
        noverlap=n_fft - hop_length
    )

    # Convert complex STFT to Log-Power Magnitude Spectrum
    magnitude = np.abs(Zxx)
    log_spectrogram = np.log10(magnitude + 1e-6)

    # Normalize log-magnitude spectrum to [0.0, 1.0] for canvas heatmap rendering
    min_val = np.min(log_spectrogram)
    max_val = np.max(log_spectrogram)
    if max_val > min_val:
        norm_spectrogram = (log_spectrogram - min_val) / (max_val - min_val)
    else:
        norm_spectrogram = np.zeros_like(log_spectrogram)

    # Downsample time dimension if too large for smooth canvas rendering
    max_time_frames = 200
    if norm_spectrogram.shape[1] > max_time_frames:
        indices = np.linspace(0, norm_spectrogram.shape[1] - 1, num=max_time_frames, dtype=int)
        norm_spectrogram = norm_spectrogram[:, indices]
        times = times[indices]

    return {
        "frequencies": freqs.tolist()[:128],  # Limit to 0-8kHz bins
        "times": [round(float(t), 2) for t in times],
        "intensity": norm_spectrogram[:128, :].tolist(),
        "num_frames": norm_spectrogram.shape[1],
        "num_freq_bins": min(128, len(freqs))
    }
