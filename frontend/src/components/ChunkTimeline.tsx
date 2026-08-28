import React from 'react';
import { Layers, AlertTriangle, ShieldCheck } from 'lucide-react';
import { ChunkPrediction } from '../types/analysis';

interface ChunkTimelineProps {
  chunks: ChunkPrediction[];
}

export default function ChunkTimeline({ chunks }: ChunkTimelineProps) {
  if (!chunks || chunks.length === 0) return null;

  return (
    <div className="neu-card p-6 space-y-4">
      <div className="flex items-center justify-between border-b border-neumorphism-border pb-3">
        <div className="flex items-center space-x-2">
          <Layers className="w-5 h-5 text-accent-blue" />
          <h4 className="text-sm font-bold text-slate-200">Segment-Level Chunk Analysis (3.0s Windows)</h4>
        </div>
        <span className="text-xs font-mono text-slate-400">
          Total Chunks: <strong className="text-slate-200">{chunks.length}</strong>
        </span>
      </div>

      {/* Visual Chunk Bar Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
        {chunks.map((chunk) => {
          const synthPct = Math.round(chunk.synthetic_probability * 100);
          const isHighRisk = chunk.synthetic_probability > 0.50;
          return (
            <div
              key={chunk.chunk_index}
              className={`p-3 rounded-xl border text-center space-y-2 transition-all duration-200 ${
                isHighRisk
                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-300 shadow-glow-red'
                  : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-mono font-bold">
                <span>C#{chunk.chunk_index + 1}</span>
                <span>{chunk.start_sec}s - {chunk.end_sec}s</span>
              </div>

              <div className="text-lg font-extrabold font-mono">
                {synthPct}% <span className="text-[10px] uppercase font-normal text-slate-400">Risk</span>
              </div>

              <div className="w-full h-1.5 bg-bg-inset rounded-full overflow-hidden">
                <div
                  className={`h-full ${isHighRisk ? 'bg-rose-500' : 'bg-emerald-500'}`}
                  style={{ width: `${synthPct}%` }}
                />
              </div>

              <div className="text-[10px] font-semibold tracking-wider uppercase font-mono">
                {isHighRisk ? 'SYNTHETIC' : 'GENUINE'}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
