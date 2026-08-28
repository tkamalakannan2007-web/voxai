import React from 'react';
import { ShieldCheck, ShieldAlert, AlertTriangle, Cpu, Zap, Activity } from 'lucide-react';
import { AnalysisResult } from '../types/analysis';

interface DeepfakeScoreCardProps {
  result: AnalysisResult;
}

export default function DeepfakeScoreCard({ result }: DeepfakeScoreCardProps) {
  if (result.label === 'MODEL NOT AVAILABLE') {
    return (
      <div className="neu-card p-6 border-2 border-rose-500/30 bg-rose-500/5 text-center space-y-3">
        <AlertTriangle className="w-10 h-10 text-rose-400 mx-auto" />
        <h3 className="text-lg font-bold text-rose-300 uppercase tracking-wide">MODEL NOT AVAILABLE</h3>
        <p className="text-xs text-slate-400 max-w-md mx-auto">
          {result.error || 'PyTorch deepfake model weights could not be loaded. Please configure MODEL_PATH or toggle DEMO MODE.'}
        </p>
      </div>
    );
  }

  const authScorePct = result.authenticity_score !== null ? Math.round(result.authenticity_score * 100) : 0;
  const synthProbPct = result.synthetic_probability !== null ? (result.synthetic_probability * 100).toFixed(1) : '0';
  const confidencePct = result.confidence !== null ? (result.confidence * 100).toFixed(1) : '0';

  const isReal = result.label === 'REAL';
  const isSynthetic = result.label === 'SYNTHETIC';
  const isUncertain = result.label === 'UNCERTAIN';

  const badgeColor = isReal
    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
    : isSynthetic
    ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
    : 'bg-amber-500/10 border-amber-500/30 text-amber-400';

  const strokeColor = isReal ? '#10b981' : isSynthetic ? '#ef4444' : '#f59e0b';

  return (
    <div className="neu-card p-6 space-y-6">
      <div className="flex items-center justify-between border-b border-neumorphism-border pb-4">
        <div className="flex items-center space-x-3">
          <div className={`p-2.5 rounded-xl border ${badgeColor}`}>
            {isReal ? (
              <ShieldCheck className="w-6 h-6" />
            ) : isSynthetic ? (
              <ShieldAlert className="w-6 h-6" />
            ) : (
              <AlertTriangle className="w-6 h-6" />
            )}
          </div>
          <div>
            <div className="text-xs font-mono text-slate-400 uppercase tracking-wider">Classification Result</div>
            <h3 className="text-xl font-extrabold text-slate-100 flex items-center space-x-2">
              <span>{isReal ? 'LIKELY GENUINE' : isSynthetic ? 'LIKELY SYNTHETIC / CLONED' : 'UNCERTAIN VERIFICATION REQUIRED'}</span>
            </h3>
          </div>
        </div>

        <div className={`px-4 py-1.5 rounded-xl border text-xs font-mono font-bold tracking-wider ${badgeColor}`}>
          {result.label}
        </div>
      </div>

      {/* Main Score Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
        {/* Radial Score Gauge */}
        <div className="flex flex-col items-center justify-center p-4 bg-bg-inset rounded-2xl border border-neumorphism-border shadow-neu-inset">
          <div className="relative w-36 h-36 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
              <path
                className="text-bg-main"
                strokeWidth="3.5"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <path
                strokeWidth="3.5"
                strokeDasharray={`${authScorePct}, 100`}
                strokeLinecap="round"
                stroke={strokeColor}
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                className="transition-all duration-1000 ease-out"
              />
            </svg>
            <div className="absolute flex flex-col items-center justify-center text-center">
              <span className="text-3xl font-extrabold font-mono text-slate-100">{authScorePct}%</span>
              <span className="text-[10px] font-semibold text-slate-400 tracking-wide uppercase mt-0.5">Authenticity</span>
            </div>
          </div>
        </div>

        {/* Deepfake vs Confidence Metrics */}
        <div className="space-y-4 md:col-span-2">
          <div className="neu-card p-4 space-y-2">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-slate-400">Synthetic Probability:</span>
              <span className="font-mono text-slate-200 font-bold">{synthProbPct}%</span>
            </div>
            <div className="w-full h-2.5 bg-bg-inset rounded-full overflow-hidden shadow-neu-inset">
              <div
                className={`h-full transition-all duration-700 ${
                  Number(synthProbPct) > 50 ? 'bg-rose-500' : 'bg-emerald-500'
                }`}
                style={{ width: `${synthProbPct}%` }}
              />
            </div>
          </div>

          <div className="neu-card p-4 space-y-2">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-slate-400">Model Confidence:</span>
              <span className="font-mono text-slate-200 font-bold">{confidencePct}%</span>
            </div>
            <div className="w-full h-2.5 bg-bg-inset rounded-full overflow-hidden shadow-neu-inset">
              <div
                className="h-full bg-accent-blue transition-all duration-700"
                style={{ width: `${confidencePct}%` }}
              />
            </div>
          </div>

          {/* Footer Metadata */}
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 px-1">
            <span className="flex items-center space-x-1">
              <Zap className="w-3.5 h-3.5 text-accent-blue" />
              <span>Inference Latency: <strong className="text-slate-200">{result.latency_ms} ms</strong></span>
            </span>

            <span className="flex items-center space-x-1">
              <Cpu className="w-3.5 h-3.5 text-slate-400" />
              <span>Chunks Analyzed: <strong className="text-slate-200">{result.chunks.length}</strong></span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
