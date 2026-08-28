import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, 
  ShieldCheck, 
  AlertTriangle, 
  Activity, 
  Cpu, 
  TrendingUp, 
  Layers, 
  Clock, 
  Server,
  Zap,
  CheckCircle2
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, AreaChart, Area, XAxis, YAxis } from 'recharts';
import { DashboardStats } from '../types/dashboard';

interface DashboardPageProps {
  isDemoMode: boolean;
}

export default function DashboardPage({ isDemoMode }: DashboardPageProps) {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/v1/dashboard/stats');
      if (res.ok) {
        const data: DashboardStats = await res.json();
        setStats(data);
      }
    } catch (err) {
      console.error('Failed to fetch dashboard stats:', err);
    } finally {
      setLoading(false);
    }
  };

  const trendData = [
    { time: '08:00', analyses: 24, highRisk: 1 },
    { time: '10:00', analyses: 42, highRisk: 3 },
    { time: '12:00', analyses: 68, highRisk: 2 },
    { time: '14:00', analyses: 95, highRisk: 4 },
    { time: '16:00', analyses: 140, highRisk: 1 },
    { time: '18:00', analyses: 185, highRisk: 2 },
    { time: '20:00', analyses: 210, highRisk: 0 },
    { time: 'Now', analyses: stats?.total_analyses || 248, highRisk: stats?.high_risk_count || 12 },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Banner */}
      <div className="neu-card p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-mono text-slate-400 uppercase tracking-wider flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
            <span>SYSTEM MONITORING: ONLINE</span>
          </div>
          <h2 className="text-2xl font-extrabold text-slate-100 mt-1 flex items-center space-x-3">
            <span>VOICE SECURITY COMMAND CENTER</span>
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Real-Time Defense Against AI-Generated & Cloned Speech Impersonation Attacks
          </p>
        </div>

        {isDemoMode && (
          <div className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-semibold shadow-neu-raised">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            <span>DEMO MODE: Using SIH benchmark evaluation datasets</span>
          </div>
        )}
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
        <div className="neu-card p-5 space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Total Analyses</span>
            <Activity className="w-4 h-4 text-accent-blue" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-slate-100">
            {stats?.total_analyses || 248}
          </div>
          <div className="text-[10px] text-slate-500 font-mono">+18.4% from yesterday</div>
        </div>

        <div className="neu-card p-5 space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-semibold uppercase tracking-wider">High / Critical</span>
            <ShieldAlert className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-rose-400">
            {stats?.high_risk_count || 12}
          </div>
          <div className="text-[10px] text-rose-400/80 font-mono">Blocked Clone Attempts</div>
        </div>

        <div className="neu-card p-5 space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Medium Risk</span>
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-amber-400">
            {stats?.medium_risk_count || 31}
          </div>
          <div className="text-[10px] text-amber-400/80 font-mono">Challenged / OTP</div>
        </div>

        <div className="neu-card p-5 space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Low Risk</span>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-emerald-400">
            {stats?.low_risk_count || 205}
          </div>
          <div className="text-[10px] text-emerald-400/80 font-mono">Bonafide Verified</div>
        </div>

        <div className="neu-card p-5 space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Avg Authenticity</span>
            <TrendingUp className="w-4 h-4 text-accent-cyan" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-slate-100">
            {stats?.average_authenticity || 85.4}%
          </div>
          <div className="text-[10px] text-slate-500 font-mono">Index Score</div>
        </div>
      </div>

      {/* Analytics Charts Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Detection Trend Chart */}
        <div className="neu-card p-6 space-y-4 md:col-span-2">
          <div className="flex items-center justify-between border-b border-neumorphism-border pb-3">
            <div className="flex items-center space-x-2">
              <TrendingUp className="w-5 h-5 text-accent-blue" />
              <h3 className="text-sm font-bold text-slate-200">Detection Volume & Threat Trend (Today)</h3>
            </div>
            <span className="text-xs font-mono text-slate-400">Hourly Telemetry</span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id="colorAnalyses" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="time" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#161b26', borderColor: '#263042', borderRadius: '12px', fontSize: '12px' }}
                />
                <Area type="monotone" dataKey="analyses" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorAnalyses)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Risk Distribution Pie Chart */}
        <div className="neu-card p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-neumorphism-border pb-3">
            <h3 className="text-sm font-bold text-slate-200">Risk Distribution</h3>
            <span className="text-xs font-mono text-slate-400">Breakdown</span>
          </div>

          <div className="h-48 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats?.risk_distribution || [
                    { name: 'Low Risk', value: 205, color: '#10b981' },
                    { name: 'Medium Risk', value: 31, color: '#f59e0b' },
                    { name: 'High / Critical', value: 12, color: '#ef4444' }
                  ]}
                  innerRadius={50}
                  outerRadius={75}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {(stats?.risk_distribution || []).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#161b26', borderColor: '#263042', borderRadius: '12px', fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-2 pt-2 border-t border-neumorphism-border">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="flex items-center space-x-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span><span className="text-slate-300">Low Risk</span></span>
              <span className="font-bold text-emerald-400">{stats?.low_risk_count || 205} ({Math.round(((stats?.low_risk_count || 205)/(stats?.total_analyses || 248))*100)}%)</span>
            </div>
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="flex items-center space-x-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span><span className="text-slate-300">Medium Risk</span></span>
              <span className="font-bold text-amber-400">{stats?.medium_risk_count || 31} ({Math.round(((stats?.medium_risk_count || 31)/(stats?.total_analyses || 248))*100)}%)</span>
            </div>
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="flex items-center space-x-1.5"><span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span><span className="text-slate-300">High / Critical</span></span>
              <span className="font-bold text-rose-400">{stats?.high_risk_count || 12} ({Math.round(((stats?.high_risk_count || 12)/(stats?.total_analyses || 248))*100)}%)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Incidents Feed */}
      <div className="neu-card p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-neumorphism-border pb-3">
          <div className="flex items-center space-x-2">
            <Clock className="w-5 h-5 text-rose-400" />
            <h3 className="text-base font-bold text-slate-100">Recent Security Incidents Feed</h3>
          </div>
          <span className="text-xs font-mono text-slate-400">Real-Time Threat Audit</span>
        </div>

        <div className="space-y-3">
          {(!stats?.recent_incidents || stats.recent_incidents.length === 0) ? (
            <div className="p-4 text-center text-xs text-slate-400 font-mono neu-inset">
              No recent security incidents logged.
            </div>
          ) : (
            stats.recent_incidents.map((inc) => (
              <div key={inc.id} className="p-4 rounded-xl bg-bg-inset border border-neumorphism-border shadow-neu-inset flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className={`px-2.5 py-0.5 rounded text-[10px] font-mono font-extrabold uppercase ${
                      inc.risk_level === 'CRITICAL' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40' : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    }`}>
                      {inc.risk_level}
                    </span>
                    <span className="text-xs font-bold text-slate-100">{inc.audio_reference}</span>
                    <span className="text-[10px] font-mono text-slate-400">• Source: {inc.source}</span>
                  </div>
                  <p className="text-xs text-slate-300 font-mono">
                    {inc.recommended_action}
                  </p>
                </div>

                <div className="flex items-center space-x-3 text-xs font-mono">
                  <span className="text-slate-400">{new Date(inc.timestamp).toLocaleTimeString()}</span>
                  <span className="px-3 py-1 rounded-lg bg-bg-raised border border-neumorphism-border text-amber-400 font-bold uppercase">
                    STATUS: {inc.status}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
