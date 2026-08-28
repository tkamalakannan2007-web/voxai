import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, 
  Activity, 
  Mic, 
  Upload, 
  PhoneCall, 
  UserCheck, 
  History, 
  Sliders, 
  Radio, 
  Cpu, 
  HelpCircle, 
  CheckCircle2, 
  AlertTriangle,
  Server,
  ToggleLeft,
  ToggleRight
} from 'lucide-react';
import DashboardPage from './pages/DashboardPage';
import AnalyzeVoicePage from './pages/AnalyzeVoicePage';
import SpeakerVerificationPage from './pages/SpeakerVerificationPage';
import DetectionHistoryPage from './pages/DetectionHistoryPage';
import LiveDetectionPage from './pages/LiveDetectionPage';
import SimulatedCallSecurityPage from './pages/SimulatedCallSecurityPage';
import IncidentManagementPage from './pages/IncidentManagementPage';
import SyntheticVoiceLabPage from './pages/SyntheticVoiceLabPage';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [isDemoMode, setIsDemoMode] = useState<boolean>(true);
  const [systemHealth, setSystemHealth] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    fetchSystemHealth();
  }, []);

  const fetchSystemHealth = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/v1/system/health');
      if (res.ok) {
        const data = await res.json();
        setSystemHealth(data);
      } else {
        setSystemHealth({ status: 'OFFLINE', error: 'Backend unreachable' });
      }
    } catch (err) {
      setSystemHealth({ status: 'OFFLINE', error: 'Connection failed' });
    } finally {
      setLoading(false);
    }
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Activity },
    { id: 'analyze', label: 'Analyze Voice', icon: Upload },
    { id: 'live', label: 'Live Detection', icon: Mic },
    { id: 'call_security', label: 'Incoming Call Defense', icon: PhoneCall },
    { id: 'speaker_verification', label: 'Speaker Verification', icon: UserCheck },
    { id: 'history', label: 'Detection History', icon: History },
    { id: 'voice_lab', label: 'Synthetic Voice Lab', icon: Radio },
    { id: 'model_status', label: 'Model Health', icon: Cpu },
    { id: 'settings', label: 'Settings', icon: Sliders },
    { id: 'help', label: 'Help / About', icon: HelpCircle },
  ];

  return (
    <div className="min-h-screen bg-bg-main text-slate-100 flex flex-col font-sans">
      {/* Top Bar */}
      <header className="h-16 bg-bg-card border-b border-neumorphism-border px-6 flex items-center justify-between shadow-neu-raised z-10">
        <div className="flex items-center space-x-3">
          <div className="p-2 rounded-xl bg-bg-inset border border-accent-blue/30 shadow-neu-inset text-accent-blue">
            <ShieldAlert className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h1 className="font-extrabold text-lg tracking-wider text-slate-100 flex items-center space-x-2">
              <span>VOXSHIELD</span>
              <span className="text-accent-blue text-xs font-mono px-2 py-0.5 rounded bg-accent-blue/10 border border-accent-blue/30">AI</span>
            </h1>
            <p className="text-[10px] text-slate-400 font-medium tracking-wide uppercase">Detect. Verify. Prevent.</p>
          </div>
        </div>

        {/* Demo Mode Toggle & System Health */}
        <div className="flex items-center space-x-6">
          {/* Demo Mode Toggle */}
          <div className="flex items-center space-x-2 bg-bg-inset px-3 py-1.5 rounded-xl border border-neumorphism-border shadow-neu-inset">
            <span className="text-xs font-semibold text-slate-300">MODE:</span>
            <button 
              onClick={() => setIsDemoMode(!isDemoMode)}
              className="flex items-center space-x-1.5 focus:outline-none"
            >
              {isDemoMode ? (
                <>
                  <span className="text-xs font-bold text-amber-400 font-mono uppercase bg-amber-400/10 px-2 py-0.5 rounded border border-amber-400/30">
                    DEMO / SIMULATION
                  </span>
                  <ToggleRight className="w-6 h-6 text-amber-400" />
                </>
              ) : (
                <>
                  <span className="text-xs font-bold text-emerald-400 font-mono uppercase bg-emerald-400/10 px-2 py-0.5 rounded border border-emerald-400/30">
                    PRODUCTION INFERENCE
                  </span>
                  <ToggleLeft className="w-6 h-6 text-emerald-400" />
                </>
              )}
            </button>
          </div>

          {/* System Health */}
          <div className="flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-bg-inset border border-neumorphism-border shadow-neu-inset">
            <Server className="w-4 h-4 text-slate-400" />
            <span className="text-xs font-medium text-slate-400">API:</span>
            {systemHealth?.status === 'ONLINE' ? (
              <span className="flex items-center space-x-1 text-xs font-bold text-emerald-400 font-mono">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping mr-1"></span>
                ONLINE
              </span>
            ) : (
              <span className="text-xs font-bold text-rose-400 font-mono">
                {loading ? 'CHECKING...' : 'OFFLINE'}
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Main Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <aside className="w-64 bg-bg-card border-r border-neumorphism-border p-4 flex flex-col justify-between shadow-neu-raised">
          <nav className="space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 ${
                    isActive
                      ? 'bg-bg-raised text-accent-blue shadow-neu-raised border border-accent-blue/20'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-bg-raised/50'
                  }`}
                >
                  <Icon className={`w-5 h-5 ${isActive ? 'text-accent-blue' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="p-3 rounded-xl bg-bg-inset border border-neumorphism-border text-center shadow-neu-inset">
            <p className="text-[11px] font-mono text-slate-400">SIH PROBLEM: SIH26104</p>
            <p className="text-[10px] text-slate-500 mt-1">VoxShield Engine v1.0.0</p>
          </div>
        </aside>

        {/* Content Area */}
        <main className="flex-1 p-8 overflow-y-auto bg-bg-main">
          {activeTab === 'dashboard' ? (
            <DashboardPage isDemoMode={isDemoMode} />
          ) : activeTab === 'analyze' ? (
            <AnalyzeVoicePage isDemoMode={isDemoMode} />
          ) : activeTab === 'live' ? (
            <LiveDetectionPage isDemoMode={isDemoMode} />
          ) : activeTab === 'call_security' ? (
            <SimulatedCallSecurityPage isDemoMode={isDemoMode} />
          ) : activeTab === 'speaker_verification' ? (
            <SpeakerVerificationPage isDemoMode={isDemoMode} />
          ) : activeTab === 'history' ? (
            <IncidentManagementPage isDemoMode={isDemoMode} />
          ) : activeTab === 'voice_lab' ? (
            <SyntheticVoiceLabPage isDemoMode={isDemoMode} />
          ) : (
            <div className="max-w-6xl mx-auto space-y-6">
              <div className="neu-card p-6 flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-extrabold text-slate-100 flex items-center space-x-3">
                    <span>Voice Security Command Center</span>
                  </h2>
                  <p className="text-sm text-slate-400 mt-1">
                    AI-Powered Real-Time Detection & Prevention of Voice Cloning Impersonation Attacks
                  </p>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
