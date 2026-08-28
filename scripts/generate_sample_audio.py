import os
import math
import wave
import struct

def generate_sine_wav(filename: str, duration_sec: float = 3.5, sample_rate: int = 16000, frequency: float = 440.0, num_channels: int = 1):
    os.makedirs(os.path.dirname(filename), exist_ok=True)
    num_samples = int(duration_sec * sample_rate)
    
    with wave.open(filename, 'w') as wav_file:
        wav_file.setnchannels(num_channels)
        wav_file.setsampwidth(2)  # 16-bit PCM
        wav_file.setframerate(sample_rate)
        
        amplitude = 16000
        for i in range(num_samples):
            # Mix a fundamental sine wave with a harmonic to sound like speech audio tone
            t = float(i) / sample_rate
            value = int(amplitude * (0.7 * math.sin(2 * math.pi * frequency * t) + 0.3 * math.sin(2 * math.pi * (frequency * 1.5) * t)))
            
            for _ in range(num_channels):
                wav_file.writeframesraw(struct.pack('<h', max(-32768, min(32767, value))))

def generate_samples():
    output_dir = os.path.join(os.path.dirname(__file__), "..", "data", "samples")
    os.makedirs(output_dir, exist_ok=True)

    # Sample 1: Clean Speech Tone (16kHz Mono, 4.0 seconds)
    sample1 = os.path.join(output_dir, "sample_speech_16k_mono.wav")
    generate_sine_wav(sample1, duration_sec=4.0, sample_rate=16000, frequency=220.0, num_channels=1)
    print(f"Generated sample 1: {sample1}")

    # Sample 2: Stereo Music Tone (44.1kHz Stereo, 5.0 seconds)
    sample2 = os.path.join(output_dir, "sample_music_44k_stereo.wav")
    generate_sine_wav(sample2, duration_sec=5.0, sample_rate=44100, frequency=330.0, num_channels=2)
    print(f"Generated sample 2: {sample2}")

    # Sample 3: Short Clip (16kHz Mono, 1.5 seconds)
    sample3 = os.path.join(output_dir, "sample_short_16k.wav")
    generate_sine_wav(sample3, duration_sec=1.5, sample_rate=16000, frequency=550.0, num_channels=1)
    print(f"Generated sample 3: {sample3}")

if __name__ == "__main__":
    generate_samples()
