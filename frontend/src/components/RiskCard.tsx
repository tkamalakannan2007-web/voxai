import React from 'react';
import { ShieldCheck, AlertOctagon, AlertTriangle, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { RiskEvaluationResponse } from '../types/risk';

interface RiskCardProps {
  risk: RiskEvaluationResponse;
}

export default function RiskCard({ risk }: RiskCardProps) {
  const isLow = risk.risk_level === 'LOW';
  const isMedium = risk.risk_level === 'MEDIUM';
  const isHigh = risk.risk_level === 'HIGH';
  const isCritical = risk.risk_level === 'CRITICAL';

  const badgeColor = isLow
    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
    : isMedium
    ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
    : isHigh
    ? 'bg-orange-500/10 border-orange-500/30 text-orange-400'
    : 'bg-rose-500/10 border-rose-500/30 text-rose-400 shadow-glow-red';

  const meterColor = isLow
    ? 'bg-emerald-500'
    : isMedium
    ? 'bg-amber-500'
    : isHigh
    ? 'bg-orange-500'
    : 'bg-rose-500';

  return (
    <div className="neu-card p-6 space-y-6">
      {/* Risk Level Header */}
      <div className="flex items-center justify-between border-b border-neumorphism-border pb-4">
        <div className="flex items-center space-x-3">
          <div className={`p-3 rounded-xl border ${badgeColor}`}>
            {isLow ? (
              <ShieldCheck className="w-6 h-6" />
            ) : isMedium ? (
              <AlertTriangle className="w-6 h-6" />
            ) : isHigh ? (
              <ShieldAlert className="w-6 h-6" />
            ) : (
              <AlertOctagon className="w-6 h-6 animate-pulse" />
            )}
          </div>
          <div>
            <div className="text-xs font-mono text-slate-400 uppercase tracking-wider">Security Decision Engine</div>
            <h3 className="text-xl font-extrabold text-slate-100 flex items-center space-x-2">
              <span>SECURITY RISK: {risk.risk_level}</span>
            </h3>
          </div>
        </div>

        <div className="text-right font-mono">
          <div className="text-2xl font-extrabold text-slate-100">{risk.risk_score} <span className="text-xs text-slate-400">/ 100</span></div>
          <div className="text-[10px] text-slate-400 uppercase">Composite Risk Index</div>
        </div>
      </div>

      {/* Risk Score Progress Bar */}
      <div className="space-y-2">
        <div className="flex justify-between text-xs font-mono text-slate-400">
          <span>0.0 (Safe)</span>
          <span>Risk Score: {risk.risk_score}</span>
          <span>100.0 (Critical)</span>
        </div>
        <div className="w-full h-3 bg-bg-inset rounded-full overflow-hidden shadow-neu-inset">
          <div
            className={`h-full transition-all duration-1000 ${meterColor}`}
            style={{ width: `${risk.risk_score}%` }}
          />
        </div>
      </div>

      {/* Recommended Action Banner */}
      <div className={`p-4 rounded-xl border text-sm font-bold flex items-start space-x-3 ${badgeColor}`}>
        <CheckCircle2 className="w-5 h-5 flex-shrink-0 mt-0.5" />
        <div>
          <div className="text-xs font-mono uppercase opacity-80">Recommended Policy Workflow:</div>
          <div className="text-base font-extrabold mt-0.5">{risk.recommended_action}</div>
        </div>
      </div>

      {/* Transparent Reasons List */}
      <div className="space-y-3 pt-1">
        <div className="text-xs font-bold text-slate-300 uppercase tracking-wider">Decision Logic Breakdown (Transparent Policy Rules):</div>
        <ul className="space-y-2">
          {risk.reasons.map((reason, idx) => (
            <li key={idx} className="text-xs font-mono text-slate-300 flex items-center space-x-2 bg-bg-inset p-2.5 rounded-lg border border-neumorphism-border">
              <span className="w-1.5 h-1.5 rounded-full bg-accent-blue flex-shrink-0"></span>
              <span>{reason}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
