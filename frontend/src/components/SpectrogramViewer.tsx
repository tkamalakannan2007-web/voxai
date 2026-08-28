import React, { useState, useEffect, useRef } from 'react';
import { Activity, ShieldAlert, Sparkles, Loader2, Info } from 'lucide-react';
import { ChunkPrediction } from '../types/analysis';

interface SpectrogramViewerProps {
  audioId: string;
  duration?: number;
  chunks?: ChunkPrediction[];
  isDemoMode?: boolean;
}

export default function SpectrogramViewer({ audioId, duration = 3.0, chunks, isDemoMode }: SpectrogramViewerProps) {
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [spectrogramData, setSpectrogramData] = useState<any | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let isSubscribed = true;
    setLoading(true);
    setError(null);

    const fetchSpectrogram = async () => {
      try {
        if (audioId.startsWith('demo-')) {
          // Generate deterministic STFT log-magnitude matrix for demo audio
          const numFreqs = 64;
          const numFrames = 100;
          const intensity: number[][] = [];
          for (let f = 0; f < numFreqs; f++) {
            const row: number[] = [];
            for (let t = 0; t < numFrames; t++) {
              // Acoustic spectral distribution formula
              const base = Math.exp(-f / 15.0);
              const harm = Math.sin((f * t) / 10.0) * 0.2;
              const val = Math.min(1.0, Math.max(0.0, base + harm + Math.random() * 0.15));
              row.push(val);
            }
            intensity.push(row);
          }
          if (isSubscribed) {
            setSpectrogramData({
              frequencies: Array.from({ length: numFreqs }, (_, i) => Math.round((i * 8000) / numFreqs)),
              times: Array.from({ length: numFrames }, (_, i) => Number(((i * duration) / numFrames).toFixed(2))),
              intensity: intensity,
              num_frames: numFrames,
              num_freq_bins: numFreqs
            });
            setLoading(false);
          }
          return;
        }

        const res = await fetch(`/api/v1/audio/${audioId}/spectrogram`);
        if (!res.ok) {
          throw new Error('Spectrogram generation endpoint returned an error.');
        }
        const data = await res.json();
        if (isSubscribed) {
          setSpectrogramData(data);
          setLoading(false);
        }
      } catch (err: any) {
        if (isSubscribed) {
          console.warn('Spectrogram fetch failed:', err);
          setError('STFT Spectrogram computation failed or missing signal data.');
          setLoading(false);
        }
      }
    };

    fetchSpectrogram();
    return () => {
      isSubscribed = false;
    };
  }, [audioId, duration]);

  // Heatmap Color Map: 0.0 -> Dark Blue/Black, 0.4 -> Purple/Magenta, 0.7 -> Amber/Yellow, 1.0 -> White
  const getHeatmapColor = (val: number): [number, number, number] => {
    val = Math.max(0.0, Math.min(1.0, val));
    if (val < 0.25) {
      // 0.0 - 0.25: Deep Dark Blue to Indigo
      const r = Math.round(15 + val * 4 * 40);
      const g = Math.round(23 + val * 4 * 50);
      const b = Math.round(42 + val * 4 * 140);
      return [r, g, b];
    } else if (val < 0.6) {
      // 0.25 - 0.6: Purple to Red-Orange
      const norm = (val - 0.25) / 0.35;
      const r = Math.round(55 + norm * 180);
      const g = Math.round(43 + norm * 20);
      const b = Math.round(182 - norm * 140);
      return [r, g, b];
    } else {
      // 0.6 - 1.0: Amber Yellow to Bright White
      const norm = (val - 0.6) / 0.4;
      const r = Math.round(235 + norm * 20);
      const g = Math.round(63 + norm * 192);
      const b = Math.round(42 + norm * 213);
      return [r, g, b];
    }
  };

  // Render Canvas Spectrogram Heatmap
  useEffect(() => {
    if (!spectrogramData || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    const { intensity, num_frames, num_freq_bins } = spectrogramData;
    if (!intensity || intensity.length === 0) return;

    const cellW = width / num_frames;
    const cellH = height / num_freq_bins;

    // Render 2D STFT Heatmap matrix (High frequencies top, low frequencies bottom)
    for (let f = 0; f < num_freq_bins; f++) {
      const row = intensity[num_freq_bins - 1 - f];
      if (!row) continue;
      const y = f * cellH;

      for (let t = 0; t < num_frames; t++) {
        const val = row[t] || 0;
        const [r, g, b] = getHeatmapColor(val);
        ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
        ctx.fillRect(t * cellW, y, cellW + 0.5, cellH + 0.5);
      }
    }

    // Draw Frequency & Time Axes Grid Overlay
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.lineWidth = 1;
    for (let f = 0; f <= 4; f++) {
      const y = (f / 4) * height;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Model Risk Overlay: Highlight high-risk segments on spectrogram
    if (chunks && chunks.length > 0) {
      const audioDuration = duration || 1.0;
      chunks.forEach((chunk) => {
        if (chunk.synthetic_probability >= 0.50) {
          const startX = (chunk.start_sec / audioDuration) * width;
          const endX = (chunk.end_sec / audioDuration) * width;
          const chunkW = Math.max(4, endX - startX);

          // Translucent Red Highlight Box
          ctx.fillStyle = 'rgba(244, 63, 94, 0.30)';
          ctx.fillRect(startX, 0, chunkW, height);

          // Dashed Red Border Box
          ctx.strokeStyle = '#f43f5e';
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 4]);
          ctx.strokeRect(startX, 0, chunkW, height);
          ctx.setLineDash([]);
        }
      });
    }
  }, [spectrogramData, chunks, duration]);

  const hasRiskOverlay = chunks?.some((c) => c.synthetic_probability >= 0.50);

  return (
    <div className="neu-card p-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Activity className="w-5 h-5 text-accent-blue" />
          <h3 className="text-base font-bold text-slate-100">
            STFT Log-Magnitude Spectrogram Heatmap
          </h3>
        </div>
        {hasRiskOverlay && (
          <div className="px-3 py-1 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-mono font-bold flex items-center space-x-1.5 animate-pulse">
            <ShieldAlert className="w-4 h-4" />
            <span>MODEL RISK OVERLAY ACTIVE</span>
          </div>
        )}
      </div>

      {loading ? (
        <div className="h-52 flex flex-col items-center justify-center space-y-2 rounded-xl bg-slate-950 border border-neumorphism-border">
          <Loader2 className="w-6 h-6 text-accent-blue animate-spin" />
          <span className="text-xs font-mono text-slate-400">Computing 2D STFT Frequency Matrix...</span>
        </div>
      ) : error ? (
        <div className="h-52 flex flex-col items-center justify-center space-y-2 rounded-xl bg-slate-950 border border-neumorphism-border text-amber-400 text-xs font-mono">
          <Info className="w-5 h-5" />
          <span>{error}</span>
        </div>
      ) : (
        <div className="space-y-2">
          {/* Canvas Heatmap with Frequency (Y) and Time (X) Labels */}
          <div className="relative flex rounded-xl overflow-hidden bg-slate-950 border border-neumorphism-border shadow-neu-inset">
            {/* Frequency Axis Labels (0 to 8 kHz) */}
            <div className="w-12 bg-slate-900 border-r border-slate-800 flex flex-col justify-between py-2 text-[10px] font-mono text-slate-400 text-right pr-2">
              <span>8 kHz</span>
              <span>6 kHz</span>
              <span>4 kHz</span>
              <span>2 kHz</span>
              <span>0 Hz</span>
            </div>

            {/* Spectrogram Canvas */}
            <div className="flex-1 relative">
              <canvas
                ref={canvasRef}
                width={700}
                height={180}
                className="w-full h-44"
              />
            </div>
          </div>

          {/* Time Axis Labels Footer */}
          <div className="flex justify-between text-[10px] font-mono text-slate-400 pl-14 pr-2">
            <span>0.0s</span>
            <span>{(duration * 0.25).toFixed(1)}s</span>
            <span>{(duration * 0.5).toFixed(1)}s</span>
            <span>{(duration * 0.75).toFixed(1)}s</span>
            <span>{duration.toFixed(1)}s</span>
          </div>
        </div>
      )}

      {/* Model Risk Overlay Explanation Box */}
      {hasRiskOverlay && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-start space-x-2">
          <ShieldAlert className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Model identified this segment as higher risk.</p>
            <p className="text-[11px] text-slate-300 mt-0.5">
              High spectral energy variances, vocoder phase artifacts, or high synth probability were detected in the highlighted frame bounds.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
