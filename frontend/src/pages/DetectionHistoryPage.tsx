import React, { useState, useEffect } from 'react';
import { History, Search, Filter, Play, ShieldAlert, ShieldCheck, AlertTriangle, Eye, X, Loader2 } from 'lucide-react';
import { DetectionRecord } from '../types/history';

interface DetectionHistoryPageProps {
  isDemoMode: boolean;
}

export default function DetectionHistoryPage({ isDemoMode }: DetectionHistoryPageProps) {
  const [records, setRecords] = useState<DetectionRecord[]>([]);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [riskFilter, setRiskFilter] = useState<string>('ALL');
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedRecord, setSelectedRecord] = useState<DetectionRecord | null>(null);

  useEffect(() => {
    fetchHistory();
  }, [searchTerm, riskFilter]);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (searchTerm.trim()) params.append('q', searchTerm.trim());
      if (riskFilter !== 'ALL') params.append('risk_level', riskFilter);

      const res = await fetch(`/api/v1/analyses?${params.toString()}`);
      if (res.ok) {
        const data: DetectionRecord[] = await res.json();
        setRecords(data);
      }
    } catch (err) {
      console.error('Failed to fetch detection history:', err);
    } finally {
      setLoading(false);
    }
  };

  const getBadgeStyle = (risk: string) => {
    switch (risk) {
      case 'LOW':
        return 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400';
      case 'MEDIUM':
        return 'bg-amber-500/10 border-amber-500/30 text-amber-400';
      case 'HIGH':
        return 'bg-orange-500/10 border-orange-500/30 text-orange-400';
      case 'CRITICAL':
        return 'bg-rose-500/10 border-rose-500/30 text-rose-400';
      default:
        return 'bg-slate-500/10 border-slate-500/30 text-slate-400';
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="neu-card p-6 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-slate-100 flex items-center space-x-2">
            <History className="w-6 h-6 text-accent-blue" />
            <span>Detection History & Incident Catalog</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Database-backed audit trail of all processed audio files, deepfake predictions, and security risk levels.
          </p>
        </div>
        <div className="px-3 py-1 rounded-xl bg-accent-blue/10 border border-accent-blue/30 text-accent-blue text-xs font-mono font-bold">
          PHASE 7 ACTIVE
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="neu-card p-4 flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Search Field */}
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search analysis history by filename..."
            className="w-full neu-input pl-9 pr-4 py-2 rounded-xl text-xs"
          />
        </div>

        {/* Risk Filter Buttons */}
        <div className="flex items-center space-x-1 bg-bg-inset p-1 rounded-xl border border-neumorphism-border shadow-neu-inset">
          {['ALL', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].map((lvl) => (
            <button
              key={lvl}
              onClick={() => setRiskFilter(lvl)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold font-mono transition-all duration-200 ${
                riskFilter === lvl
                  ? 'bg-bg-raised text-accent-blue shadow-neu-raised border border-accent-blue/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>

      {/* Data Table */}
      <div className="neu-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-bg-inset text-slate-400 font-mono text-[11px] uppercase border-b border-neumorphism-border">
              <tr>
                <th className="p-4">Timestamp</th>
                <th className="p-4">Audio File</th>
                <th className="p-4">Duration</th>
                <th className="p-4">Authenticity</th>
                <th className="p-4">Synthetic Prob</th>
                <th className="p-4">Risk Level</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neumorphism-border">
              {loading ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400 font-mono">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-accent-blue mb-2" />
                    Loading detection records...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400 font-mono">
                    No detection records found matching criteria.
                  </td>
                </tr>
              ) : (
                records.map((r) => {
                  const synthPct = r.synthetic_probability !== null ? (r.synthetic_probability * 100).toFixed(1) : 'N/A';
                  const authPct = r.authenticity_score !== null ? (r.authenticity_score * 100).toFixed(1) : 'N/A';

                  return (
                    <tr key={r.id} className="hover:bg-bg-raised/40 transition-colors">
                      <td className="p-4 font-mono text-slate-400">
                        {new Date(r.timestamp).toLocaleString()}
                      </td>
                      <td className="p-4 font-bold text-slate-100 max-w-xs truncate">
                        {r.original_filename}
                      </td>
                      <td className="p-4 font-mono">{r.duration_seconds}s</td>
                      <td className="p-4 font-mono font-bold text-emerald-400">{authPct}%</td>
                      <td className="p-4 font-mono font-bold text-rose-400">{synthPct}%</td>
                      <td className="p-4">
                        <span className={`px-2.5 py-1 rounded-lg border text-[10px] font-mono font-extrabold ${getBadgeStyle(r.risk_level)}`}>
                          {r.risk_level} ({r.risk_score})
                        </span>
                      </td>
                      <td className="p-4 text-right space-x-2">
                        <button
                          onClick={() => setSelectedRecord(r)}
                          className="neu-button px-3 py-1.5 rounded-lg text-xs font-semibold text-accent-blue flex items-center space-x-1 inline-flex hover:bg-accent-blue/10"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Inspect</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Inspection Modal */}
      {selectedRecord && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="neu-card w-full max-w-2xl p-6 space-y-5 border border-neumorphism-border relative">
            <button
              onClick={() => setSelectedRecord(null)}
              className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-slate-100 neu-button"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="border-b border-neumorphism-border pb-3">
              <span className={`px-2.5 py-1 rounded-lg border text-[10px] font-mono font-extrabold ${getBadgeStyle(selectedRecord.risk_level)}`}>
                RISK LEVEL: {selectedRecord.risk_level}
              </span>
              <h3 className="text-lg font-extrabold text-slate-100 mt-2">{selectedRecord.original_filename}</h3>
              <p className="text-xs text-slate-400 font-mono">ID: {selectedRecord.id} • {selectedRecord.timestamp}</p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="neu-inset p-3">
                <div className="text-[10px] text-slate-400 uppercase">Authenticity</div>
                <div className="text-base font-bold font-mono text-emerald-400 mt-1">
                  {selectedRecord.authenticity_score !== null ? `${(selectedRecord.authenticity_score * 100).toFixed(1)}%` : 'N/A'}
                </div>
              </div>

              <div className="neu-inset p-3">
                <div className="text-[10px] text-slate-400 uppercase">Synthetic Prob</div>
                <div className="text-base font-bold font-mono text-rose-400 mt-1">
                  {selectedRecord.synthetic_probability !== null ? `${(selectedRecord.synthetic_probability * 100).toFixed(1)}%` : 'N/A'}
                </div>
              </div>

              <div className="neu-inset p-3">
                <div className="text-[10px] text-slate-400 uppercase">Model Confidence</div>
                <div className="text-base font-bold font-mono text-accent-blue mt-1">
                  {selectedRecord.confidence_score !== null ? `${(selectedRecord.confidence_score * 100).toFixed(1)}%` : 'N/A'}
                </div>
              </div>

              <div className="neu-inset p-3">
                <div className="text-[10px] text-slate-400 uppercase">Risk Index</div>
                <div className="text-base font-bold font-mono text-slate-100 mt-1">{selectedRecord.risk_score} / 100</div>
              </div>
            </div>

            {/* Decision Reasons List */}
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-300">Security Decision Audit Trail:</div>
              <ul className="space-y-1.5 max-h-36 overflow-y-auto">
                {selectedRecord.reasons.map((r, idx) => (
                  <li key={idx} className="text-xs font-mono text-slate-300 bg-bg-inset p-2 rounded-lg border border-neumorphism-border flex items-center space-x-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-accent-blue"></span>
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-2 text-right">
              <button
                onClick={() => setSelectedRecord(null)}
                className="neu-button px-5 py-2 rounded-xl text-xs font-bold text-slate-200"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
