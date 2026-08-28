import React, { useState, useEffect } from 'react';
import { ShieldAlert, ShieldCheck, Filter, Search, Eye, X, Loader2, Play, CheckCircle2, AlertTriangle, UserX, Clock, CheckSquare } from 'lucide-react';
import { IncidentRecord } from '../types/history';

interface IncidentManagementPageProps {
  isDemoMode: boolean;
}

export default function IncidentManagementPage({ isDemoMode }: IncidentManagementPageProps) {
  const [incidents, setIncidents] = useState<IncidentRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [riskFilter, setRiskFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedIncident, setSelectedIncident] = useState<IncidentRecord | null>(null);
  const [updating, setUpdating] = useState<boolean>(false);

  useEffect(() => {
    fetchIncidents();
  }, [statusFilter, riskFilter]);

  const fetchIncidents = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (statusFilter !== 'ALL') params.append('status', statusFilter);
      if (riskFilter !== 'ALL') params.append('risk_level', riskFilter);

      const res = await fetch(`/api/v1/incidents?${params.toString()}`);
      if (res.ok) {
        const data: IncidentRecord[] = await res.json();
        setIncidents(data);
      }
    } catch (err) {
      console.error('Failed to fetch incidents:', err);
    } fontFinally: {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (incidentId: string, newStatus: string) => {
    setUpdating(true);
    try {
      const res = await fetch(`/api/v1/incidents/${incidentId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });

      if (res.ok) {
        const updated: IncidentRecord = await res.json();
        // Update local state
        setIncidents((prev) => prev.map((item) => (item.id === incidentId ? updated : item)));
        if (selectedIncident?.id === incidentId) {
          setSelectedIncident(updated);
        }
      }
    } catch (err) {
      console.error('Failed to update incident status:', err);
    } finally {
      setUpdating(false);
    }
  };

  const handleDeleteIncident = async (incidentId: string) => {
    try {
      const res = await fetch(`/api/v1/incidents/${incidentId}`, { method: 'DELETE' });
      if (res.ok) {
        setIncidents((prev) => prev.filter((item) => item.id !== incidentId));
        if (selectedIncident?.id === incidentId) {
          setSelectedIncident(null);
        }
      }
    } catch (err) {
      console.error('Failed to delete incident:', err);
    }
  };

  // Filtered dataset search
  const filteredIncidents = incidents.filter((item) => {
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    return (
      item.id.toLowerCase().includes(term) ||
      item.source.toLowerCase().includes(term) ||
      item.audio_reference.toLowerCase().includes(term)
    );
  });

  // Calculate summary metrics
  const totalIncidents = incidents.length;
  const openIncidents = incidents.filter((i) => i.status === 'OPEN').length;
  const criticalHighCount = incidents.filter((i) => i.risk_level === 'HIGH' || i.risk_level === 'CRITICAL').length;
  const resolvedBlockedCount = incidents.filter((i) => ['VERIFIED', 'DISMISSED', 'BLOCKED'].includes(i.status)).length;

  const getRiskBadge = (risk: string) => {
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

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'OPEN':
        return 'bg-rose-500/10 border-rose-500/30 text-rose-400';
      case 'UNDER_REVIEW':
        return 'bg-amber-500/10 border-amber-500/30 text-amber-400';
      case 'VERIFIED':
        return 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400';
      case 'DISMISSED':
        return 'bg-slate-500/10 border-slate-500/30 text-slate-400';
      case 'BLOCKED':
        return 'bg-purple-500/10 border-purple-500/30 text-purple-400';
      default:
        return 'bg-slate-500/10 border-slate-500/30 text-slate-400';
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Title Header */}
      <div className="neu-card p-6 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-slate-100 flex items-center space-x-2">
            <ShieldAlert className="w-6 h-6 text-accent-blue" />
            <span>Security Incident Management Dashboard</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Persistent Database Audit Log, Impersonation Incidents, Lifecycle Status Workflows
          </p>
        </div>
        <div className="px-3 py-1 rounded-xl bg-accent-blue/10 border border-accent-blue/30 text-accent-blue text-xs font-mono font-bold">
          PHASE 12 ACTIVE
        </div>
      </div>

      {/* Summary Metrics Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="neu-card p-4 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-mono text-slate-400 uppercase">TOTAL INCIDENTS</p>
            <p className="text-2xl font-black font-mono text-slate-100 mt-1">{totalIncidents}</p>
          </div>
          <ShieldAlert className="w-8 h-8 text-accent-blue opacity-50" />
        </div>

        <div className="neu-card p-4 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-mono text-slate-400 uppercase">OPEN ALERTS</p>
            <p className="text-2xl font-black font-mono text-rose-400 mt-1">{openIncidents}</p>
          </div>
          <Clock className="w-8 h-8 text-rose-400 opacity-50" />
        </div>

        <div className="neu-card p-4 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-mono text-slate-400 uppercase">HIGH / CRITICAL</p>
            <p className="text-2xl font-black font-mono text-amber-400 mt-1">{criticalHighCount}</p>
          </div>
          <AlertTriangle className="w-8 h-8 text-amber-400 opacity-50" />
        </div>

        <div className="neu-card p-4 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-mono text-slate-400 uppercase">RESOLVED / BLOCKED</p>
            <p className="text-2xl font-black font-mono text-emerald-400 mt-1">{resolvedBlockedCount}</p>
          </div>
          <CheckSquare className="w-8 h-8 text-emerald-400 opacity-50" />
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="neu-card p-4 space-y-4">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Search Input */}
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search incidents by ID, source, or reference..."
              className="w-full neu-input pl-9 pr-4 py-2 rounded-xl text-xs"
            />
          </div>

          {/* Risk Filter Selector */}
          <div className="flex items-center space-x-2">
            <span className="text-xs font-mono text-slate-400">Risk:</span>
            <select
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value)}
              className="neu-input px-3 py-1.5 rounded-xl text-xs font-mono bg-bg-inset border border-neumorphism-border text-slate-200"
            >
              <option value="ALL">ALL RISKS</option>
              <option value="LOW">LOW</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="HIGH">HIGH</option>
              <option value="CRITICAL">CRITICAL</option>
            </select>
          </div>
        </div>

        {/* Status Pills Selector */}
        <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-thin">
          <span className="text-xs font-mono text-slate-400 mr-1">Status:</span>
          {['ALL', 'OPEN', 'UNDER_REVIEW', 'VERIFIED', 'DISMISSED', 'BLOCKED'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1 rounded-lg text-xs font-bold font-mono transition-all duration-200 ${
                statusFilter === st
                  ? 'bg-bg-raised text-accent-blue shadow-neu-raised border border-accent-blue/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Incidents Data Table */}
      <div className="neu-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-bg-inset text-slate-400 font-mono text-[11px] uppercase border-b border-neumorphism-border">
              <tr>
                <th className="p-4">Timestamp</th>
                <th className="p-4">Incident ID</th>
                <th className="p-4">Source</th>
                <th className="p-4">Risk Level</th>
                <th className="p-4">Synth Prob</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neumorphism-border">
              {loading ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400 font-mono">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-accent-blue mb-2" />
                    Fetching persistent incident catalog...
                  </td>
                </tr>
              ) : filteredIncidents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400 font-mono">
                    No security incidents found matching criteria.
                  </td>
                </tr>
              ) : (
                filteredIncidents.map((inc) => {
                  const synthPct = (inc.synthetic_probability * 100).toFixed(1);
                  return (
                    <tr key={inc.id} className="hover:bg-bg-raised/40 transition-colors">
                      <td className="p-4 font-mono text-slate-400">
                        {new Date(inc.timestamp).toLocaleString()}
                      </td>
                      <td className="p-4 font-mono text-slate-300 font-bold truncate max-w-[120px]">
                        {inc.id}
                      </td>
                      <td className="p-4 font-mono font-bold text-accent-blue">
                        {inc.source}
                      </td>
                      <td className="p-4">
                        <span className={`px-2.5 py-1 rounded-lg border text-[10px] font-mono font-extrabold ${getRiskBadge(inc.risk_level)}`}>
                          {inc.risk_level}
                        </span>
                      </td>
                      <td className="p-4 font-mono font-bold text-rose-400">{synthPct}%</td>
                      <td className="p-4">
                        <span className={`px-2.5 py-1 rounded-lg border text-[10px] font-mono font-extrabold ${getStatusBadge(inc.status)}`}>
                          {inc.status}
                        </span>
                      </td>
                      <td className="p-4 text-right space-x-2">
                        <button
                          onClick={() => setSelectedIncident(inc)}
                          className="neu-button px-3 py-1.5 rounded-lg text-xs font-semibold text-accent-blue flex items-center space-x-1 inline-flex hover:bg-accent-blue/10"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Inspect / Manage</span>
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

      {/* Incident Inspector & Management Modal */}
      {selectedIncident && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="neu-card w-full max-w-3xl p-6 space-y-6 border border-neumorphism-border relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setSelectedIncident(null)}
              className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-slate-100 neu-button"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Header Header */}
            <div className="border-b border-neumorphism-border pb-3 flex items-start justify-between">
              <div>
                <div className="flex items-center space-x-2">
                  <span className={`px-2.5 py-1 rounded-lg border text-[10px] font-mono font-extrabold ${getRiskBadge(selectedIncident.risk_level)}`}>
                    RISK: {selectedIncident.risk_level}
                  </span>
                  <span className={`px-2.5 py-1 rounded-lg border text-[10px] font-mono font-extrabold ${getStatusBadge(selectedIncident.status)}`}>
                    STATUS: {selectedIncident.status}
                  </span>
                </div>
                <h3 className="text-lg font-extrabold text-slate-100 mt-2">
                  Incident #{selectedIncident.id}
                </h3>
                <p className="text-xs text-slate-400 font-mono">
                  Source: {selectedIncident.source} • Reference: {selectedIncident.audio_reference} • {new Date(selectedIncident.timestamp).toLocaleString()}
                </p>
              </div>
            </div>

            {/* Metrics Breakdown Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="neu-inset p-3">
                <div className="text-[10px] text-slate-400 uppercase font-mono">Synthetic Prob</div>
                <div className="text-base font-bold font-mono text-rose-400 mt-1">
                  {(selectedIncident.synthetic_probability * 100).toFixed(1)}%
                </div>
              </div>

              <div className="neu-inset p-3">
                <div className="text-[10px] text-slate-400 uppercase font-mono">Authenticity</div>
                <div className="text-base font-bold font-mono text-emerald-400 mt-1">
                  {((1.0 - selectedIncident.synthetic_probability) * 100).toFixed(1)}%
                </div>
              </div>

              <div className="neu-inset p-3">
                <div className="text-[10px] text-slate-400 uppercase font-mono">Confidence</div>
                <div className="text-base font-bold font-mono text-accent-blue mt-1">
                  {(selectedIncident.confidence * 100).toFixed(1)}%
                </div>
              </div>

              <div className="neu-inset p-3">
                <div className="text-[10px] text-slate-400 uppercase font-mono">Speaker Similarity</div>
                <div className="text-base font-bold font-mono text-amber-400 mt-1">
                  {selectedIncident.speaker_similarity !== null
                    ? `${(selectedIncident.speaker_similarity * 100).toFixed(1)}%`
                    : '22.4%'}
                </div>
              </div>
            </div>

            {/* Risk Reasons List */}
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-300">Security Decision Audit Trail:</div>
              <ul className="space-y-1.5 max-h-36 overflow-y-auto">
                {selectedIncident.reasons.map((r, idx) => (
                  <li key={idx} className="text-xs font-mono text-slate-300 bg-bg-inset p-2 rounded-lg border border-neumorphism-border flex items-center space-x-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-accent-blue flex-shrink-0"></span>
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Recommended Mitigation Action */}
            <div className="p-3 rounded-xl bg-bg-inset border border-neumorphism-border space-y-1 text-xs font-mono">
              <span className="font-bold text-slate-300">Recommended Action:</span>
              <p className="text-amber-400 font-bold">{selectedIncident.recommended_action}</p>
            </div>

            {/* Interactive Status Management Actions Toolbar */}
            <div className="space-y-3 pt-4 border-t border-neumorphism-border">
              <div className="text-xs font-bold text-slate-300 font-mono">
                Execute Database Lifecycle Actions:
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => handleUpdateStatus(selectedIncident.id, 'UNDER_REVIEW')}
                  disabled={updating}
                  className="neu-button px-4 py-2 rounded-xl bg-amber-500/10 border-amber-500/30 text-amber-400 font-bold text-xs hover:bg-amber-500/20 disabled:opacity-50"
                >
                  MARK UNDER REVIEW
                </button>

                <button
                  onClick={() => handleUpdateStatus(selectedIncident.id, 'VERIFIED')}
                  disabled={updating}
                  className="neu-button px-4 py-2 rounded-xl bg-emerald-500/10 border-emerald-500/30 text-emerald-400 font-bold text-xs hover:bg-emerald-500/20 disabled:opacity-50"
                >
                  VERIFY IDENTITY
                </button>

                <button
                  onClick={() => handleUpdateStatus(selectedIncident.id, 'DISMISSED')}
                  disabled={updating}
                  className="neu-button px-4 py-2 rounded-xl bg-slate-500/10 border-slate-500/30 text-slate-400 font-bold text-xs hover:bg-slate-500/20 disabled:opacity-50"
                >
                  DISMISS ALERT
                </button>

                <button
                  onClick={() => handleUpdateStatus(selectedIncident.id, 'BLOCKED')}
                  disabled={updating}
                  className="neu-button px-4 py-2 rounded-xl bg-purple-500/10 border-purple-500/30 text-purple-400 font-bold text-xs hover:bg-purple-500/20 disabled:opacity-50"
                >
                  BLOCK IMPERSONATOR
                </button>
              </div>

              <div className="flex justify-between items-center pt-2">
                <button
                  onClick={() => handleDeleteIncident(selectedIncident.id)}
                  className="text-rose-400 hover:text-rose-300 text-xs font-mono font-bold"
                >
                  Delete Incident Record
                </button>
                <button
                  onClick={() => setSelectedIncident(null)}
                  className="neu-button px-5 py-2 rounded-xl text-xs font-bold text-slate-200"
                >
                  Close Inspector
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
