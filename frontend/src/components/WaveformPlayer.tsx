import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, RotateCcw, Volume2, VolumeX, ZoomIn, ZoomOut, AlertCircle } from 'lucide-react';
import { AudioMetadata } from '../types/audio';
import { ChunkPrediction } from '../types/analysis';

interface WaveformPlayerProps {
  metadata: AudioMetadata;
  chunks?: ChunkPrediction[];
  onDelete?: (id: string) => void;
  onAnalyze?: (metadata: AudioMetadata) => void;
}

export default function WaveformPlayer({ metadata, chunks, onDelete, onAnalyze }: WaveformPlayerProps) {
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(metadata.duration_seconds || 0);
  const [volume, setVolume] = useState<number>(0.8);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [zoom, setZoom] = useState<number>(1.0);
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [loadingAudio, setLoadingAudio] = useState<boolean>(true);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Load and decode AudioBuffer using Web Audio API
  useEffect(() => {
    let isSubscribed = true;
    setLoadingAudio(true);

    const fetchAndDecode = async () => {
      try {
        const url = metadata.audio_url || `/api/v1/audio/${metadata.id}`;
        const response = await fetch(url);
        if (!response.ok) {
          throw new Error('Failed to fetch audio stream for waveform decoding.');
        }
        const arrayBuffer = await response.arrayBuffer();
        const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const decodedData = await audioCtx.decodeAudioData(arrayBuffer);

        if (isSubscribed) {
          setAudioBuffer(decodedData);
          setDuration(decodedData.duration || metadata.duration_seconds || 0);
          setLoadingAudio(false);
        }
      } catch (err: any) {
        if (isSubscribed) {
          console.warn('Audio decoding fallback:', err);
          setLoadingAudio(false);
        }
      }
    };

    fetchAndDecode();
    return () => {
      isSubscribed = false;
    };
  }, [metadata.id, metadata.audio_url]);

  // Audio volume management
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  // Draw Waveform on Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    // Draw background grid lines
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    for (let i = 0; i < height; i += 20) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(width, i);
      ctx.stroke();
    }

    if (!audioBuffer) {
      ctx.fillStyle = '#475569';
      ctx.font = '12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        loadingAudio ? 'Decoding PCM Audio Waveform...' : 'PCM Waveform View Ready',
        width / 2,
        height / 2
      );
      return;
    }

    const channelData = audioBuffer.getChannelData(0);
    const step = Math.max(1, Math.ceil((channelData.length / width) / zoom));
    const amp = height / 2;

    // Draw Chunk Risk Markers background overlays if present
    if (chunks && chunks.length > 0) {
      const audioDuration = duration || 1.0;
      chunks.forEach((chunk) => {
        const startX = (chunk.start_sec / audioDuration) * width;
        const endX = (chunk.end_sec / audioDuration) * width;
        const chunkW = Math.max(2, endX - startX);

        if (chunk.synthetic_probability >= 0.70) {
          ctx.fillStyle = 'rgba(239, 68, 68, 0.25)'; // High Risk Red
        } else if (chunk.synthetic_probability >= 0.40) {
          ctx.fillStyle = 'rgba(245, 158, 11, 0.25)'; // Medium Risk Amber
        } else {
          ctx.fillStyle = 'rgba(16, 185, 129, 0.15)'; // Low Risk Green
        }
        ctx.fillRect(startX, 0, chunkW, height);
      });
    }

    // Draw Peak Amplitudes
    ctx.beginPath();
    ctx.strokeStyle = '#38bdf8'; // Accent Cyan Blue
    ctx.lineWidth = 1.5;

    for (let i = 0; i < width; i++) {
      let min = 1.0;
      let max = -1.0;
      const startSample = Math.floor(i * step);

      for (let j = 0; j < step; j++) {
        const datum = channelData[startSample + j];
        if (datum !== undefined) {
          if (datum < min) min = datum;
          if (datum > max) max = datum;
        }
      }

      if (min === 1.0 && max === -1.0) {
        min = 0;
        max = 0;
      }

      const y1 = (1 + min) * amp;
      const y2 = (1 + max) * amp;

      ctx.moveTo(i, Math.max(2, y1));
      ctx.lineTo(i, Math.min(height - 2, y2));
    }
    ctx.stroke();

    // Draw Playhead Current Time Line
    if (duration > 0) {
      const playheadX = (currentTime / duration) * width;
      ctx.strokeStyle = '#f43f5e'; // Bright Rose Playhead
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(playheadX, 0);
      ctx.lineTo(playheadX, height);
      ctx.stroke();
    }
  }, [audioBuffer, currentTime, duration, chunks, zoom, loadingAudio]);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
      if (audioRef.current.duration) {
        setDuration(audioRef.current.duration);
      }
    }
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || !audioRef.current || !duration) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const seekTime = (clickX / rect.width) * duration;
    audioRef.current.currentTime = seekTime;
    setCurrentTime(seekTime);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 10);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}.${ms}`;
  };

  return (
    <div className="neu-card p-6 space-y-4">
      {/* Header Bar */}
      <div className="flex items-center justify-between">
        <div>
          <h4 className="font-bold text-base text-slate-100 flex items-center space-x-2">
            <span className="truncate max-w-md">{metadata.original_filename}</span>
          </h4>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            PCM STFT Audio Waveform • {metadata.sample_rate} Hz • {metadata.format}
          </p>
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center space-x-2 bg-bg-inset px-3 py-1.5 rounded-xl border border-neumorphism-border shadow-neu-inset">
          <button
            onClick={() => setZoom((z) => Math.max(1.0, z - 0.5))}
            disabled={zoom <= 1.0}
            className="text-slate-400 hover:text-slate-200 disabled:opacity-30"
            title="Zoom Out Waveform"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono font-bold text-slate-300 w-12 text-center">
            {zoom.toFixed(1)}x
          </span>
          <button
            onClick={() => setZoom((z) => Math.min(5.0, z + 0.5))}
            disabled={zoom >= 5.0}
            className="text-slate-400 hover:text-slate-200 disabled:opacity-30"
            title="Zoom In Waveform"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Hidden Native Audio Element */}
      <audio
        ref={audioRef}
        src={metadata.audio_url || `/api/v1/audio/${metadata.id}`}
        onTimeUpdate={handleTimeUpdate}
        onEnded={() => setIsPlaying(false)}
      />

      {/* Waveform Canvas Viewport */}
      <div className="relative rounded-xl overflow-hidden bg-slate-950 border border-neumorphism-border p-2 shadow-neu-inset">
        <canvas
          ref={canvasRef}
          width={800}
          height={140}
          onClick={handleCanvasClick}
          className="w-full h-36 cursor-pointer"
        />

        {/* Segment Markers Status Bar */}
        <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 px-2 pt-2 border-t border-slate-900">
          <div className="flex items-center space-x-4">
            {chunks && chunks.length > 0 ? (
              <div className="flex items-center space-x-3">
                <span className="flex items-center space-x-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                  <span>Low Risk</span>
                </span>
                <span className="flex items-center space-x-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                  <span>Med Risk</span>
                </span>
                <span className="flex items-center space-x-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                  <span>High Risk</span>
                </span>
              </div>
            ) : (
              <span className="text-amber-400/80 flex items-center space-x-1">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>Segment analysis unavailable. Run model inference below.</span>
              </span>
            )}
          </div>
          <div className="font-mono text-accent-blue">
            <span>{formatTime(currentTime)}</span> / <span>{formatTime(duration)}</span>
          </div>
        </div>
      </div>

      {/* Interactive Controls Bar */}
      <div className="flex items-center justify-between pt-2">
        <div className="flex items-center space-x-3">
          <button
            onClick={togglePlay}
            className="neu-button p-3 rounded-xl text-slate-100 hover:text-accent-blue focus:outline-none"
          >
            {isPlaying ? <Pause className="w-5 h-5 text-amber-400 fill-amber-400" /> : <Play className="w-5 h-5 text-accent-blue fill-accent-blue" />}
          </button>

          <button
            onClick={() => {
              if (audioRef.current) audioRef.current.currentTime = 0;
            }}
            className="neu-button p-3 rounded-xl text-slate-400 hover:text-slate-200"
            title="Restart Playback"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {/* Volume Control */}
          <div className="flex items-center space-x-2 bg-bg-inset px-3 py-2 rounded-xl border border-neumorphism-border shadow-neu-inset">
            <button onClick={() => setIsMuted(!isMuted)} className="text-slate-400 hover:text-slate-200">
              {isMuted || volume === 0 ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={isMuted ? 0 : volume}
              onChange={(e) => {
                setVolume(parseFloat(e.target.value));
                setIsMuted(false);
              }}
              className="w-20 h-1.5 bg-bg-main rounded appearance-none cursor-pointer accent-accent-blue"
            />
          </div>
        </div>

        <div className="flex items-center space-x-3">
          {onAnalyze && (
            <button
              onClick={() => onAnalyze(metadata)}
              className="neu-button px-5 py-2.5 rounded-xl bg-accent-blue/10 border-accent-blue/30 text-accent-blue font-bold text-xs flex items-center space-x-2 hover:bg-accent-blue/20"
            >
              <span>RUN DEEPFAKE INFERENCE</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
