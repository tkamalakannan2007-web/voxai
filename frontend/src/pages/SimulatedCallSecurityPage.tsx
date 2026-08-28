import React, { useState, useEffect, useRef } from 'react';
import { PhoneCall, PhoneOff, ShieldAlert, ShieldCheck, Volume2, VolumeX, KeyRound, Smartphone, UserCheck, AlertTriangle, CheckCircle2, FileText, Loader2, Sparkles } from 'lucide-react';

interface SimulatedCallSecurityPageProps {
  isDemoMode: boolean;
}

export default function SimulatedCallSecurityPage({ isDemoMode }: SimulatedCallSecurityPageProps) {
  const [callActive, setCallActive] = useState<boolean>(true);
  const [isClonedScenario, setIsClonedScenario] = useState<boolean>(true);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [showVerifyModal, setShowVerifyModal] = useState<boolean>(false);
  const [activeVerificationTab, setActiveVerificationTab] = useState<'otp' | 'device' | 'speaker' | 'manual'>('otp');
  const [verificationStatus, setVerificationStatus] = useState<'IDLE' | 'PENDING' | 'SUCCESS' | 'FAILED'>('IDLE');
  const [otpInput, setOtpInput] = useState<string>('');
  const [loggedIncidentId, setLoggedIncidentId] = useState<string | null>(null);
  const [reporting, setReporting] = useState<boolean>(false);

  // Audio Playback Simulation
  const [audioProgress, setAudioProgress] = useState<number>(0);
  const [syntheticProb, setSyntheticProb] = useState<number>(0.895);
  const [authenticityScore, setAuthenticityScore] = useState<number>(0.105);
  const [confidence, setConfidence] = useState<number>(0.942);
  const [riskLevel, setRiskLevel] = useState<string>('HIGH');

  useEffect(() => {
    if (isClonedScenario) {
      setSyntheticProb(0.895);
      setAuthenticityScore(0.105);
      setRiskLevel('HIGH');
      setConfidence(0.942);
    } else {
      setSyntheticProb(0.085);
      setAuthenticityScore(0.915);
      setRiskLevel('LOW');
      setConfidence(0.961);
    }
  }, [isClonedScenario]);

  // Audio play progress timer simulation
  useEffect(() => {
    let interval: any = null;
    if (callActive) {
      interval = setInterval(() => {
        setAudioProgress((prev) => (prev + 1) % 60);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [callActive]);

  const handleDeclineCall = () => {
    setCallActive(false);
  };

  const handleToggleScenario = () => {
    setIsClonedScenario(!isClonedScenario);
    setVerificationStatus('IDLE');
    setLoggedIncidentId(null);
  };

  // Authoritative Backend Database Incident Creation
  const handleReportIncident = async () => {
    setReporting(true);
    try {
      const res = await fetch('/api/v1/incidents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          risk_level: riskLevel,
          synthetic_probability: syntheticProb,
          speaker_similarity: isClonedScenario ? 0.22 : 0.94,
          confidence: confidence,
          source: 'SIMULATED_CALL',
          audio_reference: isClonedScenario ? 'cloned_executive_voice.wav' : 'genuine_caller.wav',
          reasons: [
            'Deepfake Voice Detector classified frame spectral anomalies',
            'Low speaker verification identity match score',
            'High synthetic neural probability during live call stream'
          ],
          recommended_action: 'BLOCK_IMPERSONATOR_AND_CHALLENGE_IDENTITY'
        })
      });

      if (res.ok) {
        const incidentData = await res.json();
        setLoggedIncidentId(incidentData.id);
      }
    } catch (err) {
      console.error('Failed to report incident:', err);
    } finally {
      setReporting(false);
    }
  };

  // Verification Workflows
  const handleVerifyOtp = () => {
    setVerificationStatus('PENDING');
    setTimeout(() => {
      if (otpInput === '789012' || isDemoMode) {
        setVerificationStatus('SUCCESS');
      } else {
        setVerificationStatus('FAILED');
      }
    }, 1200);
  };

  const handleVerifySpeaker = () => {
    setVerificationStatus('PENDING');
    setTimeout(() => {
      if (!isClonedScenario) {
        setVerificationStatus('SUCCESS');
      } else {
        setVerificationStatus('FAILED');
      }
    }, 1500);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Title Header */}
      <div className="neu-card p-6 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-slate-100 flex items-center space-x-2">
            <span>Simulated Incoming Call Defense</span>
            <PhoneCall className="w-5 h-5 text-accent-blue animate-pulse" />
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Real-Time Telephony Defense Simulation & Defensive Impersonation Impairment Policy
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={handleToggleScenario}
            className="px-3 py-1.5 rounded-xl bg-bg-inset border border-neumorphism-border text-xs font-mono font-bold text-slate-300 hover:text-accent-blue"
          >
            SWITCH: {isClonedScenario ? 'CLONED IMPERSONATION' : 'GENUINE CALLER'}
          </button>
          <div className="px-3 py-1 rounded-xl bg-accent-blue/10 border border-accent-blue/30 text-accent-blue text-xs font-mono font-bold">
            PHASE 11 ACTIVE
          </div>
        </div>
      </div>

      {/* Incident Logged Success Notification */}
      {loggedIncidentId && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center justify-between font-mono">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            <span>INCIDENT LOGGED TO DATABASE: #{loggedIncidentId}</span>
          </div>
          <span className="text-[10px] text-slate-400 uppercase">Status: OPEN • Saved</span>
        </div>
      )}

      {/* Main Call Security Card */}
      <div className="neu-card p-8 space-y-6">
        {/* Caller Header Card */}
        <div className="flex items-center justify-between p-4 rounded-xl bg-bg-inset border border-neumorphism-border shadow-neu-inset">
          <div className="flex items-center space-x-4">
            <div className={`p-3 rounded-full border ${callActive ? 'bg-accent-blue/10 text-accent-blue border-accent-blue/30' : 'bg-slate-800 text-slate-500 border-slate-700'}`}>
              <PhoneCall className={`w-6 h-6 ${callActive ? 'animate-bounce' : ''}`} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-100">
                {isClonedScenario ? 'Unknown Caller (+1 800-555-0199)' : 'Executive VP (+1 415-555-0144)'}
              </h3>
              <p className="text-xs font-mono text-slate-400">
                {isClonedScenario ? 'Flagged Incoming Call • Urgent Fund Transfer Request' : 'Verified Contact • Operational Review Call'}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-4 font-mono text-xs">
            <div className="flex items-center space-x-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
              <span className="text-slate-300">ANALYSIS: ● RUNNING</span>
            </div>
            <span className="text-slate-400">
              00:{audioProgress < 10 ? `0${audioProgress}` : audioProgress}
            </span>
          </div>
        </div>

        {/* High Risk Impersonation Alert Banner */}
        {riskLevel === 'HIGH' && (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <ShieldAlert className="w-6 h-6 text-rose-400 flex-shrink-0 animate-pulse" />
              <div>
                <p className="font-extrabold text-sm text-rose-400">
                  ⚠ LIKELY CLONED VOICE — IMPERSONATION ATTACK DETECTED
                </p>
                <p className="text-[11px] text-slate-300">
                  Model detected high synthetic acoustic features ({(syntheticProb * 100).toFixed(1)}%). Identity verification required before proceeding.
                </p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-lg bg-rose-500/20 text-rose-400 font-mono font-bold text-xs">
              RISK: HIGH
            </span>
          </div>
        )}

        {/* Real-Time Security Metrics Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs font-mono">
          <div className="p-4 rounded-xl bg-bg-inset border border-neumorphism-border text-center">
            <span className="text-slate-400 text-[10px]">AUTHENTICITY</span>
            <p className={`text-xl font-extrabold mt-1 ${authenticityScore >= 0.5 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {(authenticityScore * 100).toFixed(1)}%
            </p>
          </div>

          <div className="p-4 rounded-xl bg-bg-inset border border-neumorphism-border text-center">
            <span className="text-slate-400 text-[10px]">SYNTHETIC PROBABILITY</span>
            <p className={`text-xl font-extrabold mt-1 ${syntheticProb >= 0.5 ? 'text-rose-400' : 'text-emerald-400'}`}>
              {(syntheticProb * 100).toFixed(1)}%
            </p>
          </div>

          <div className="p-4 rounded-xl bg-bg-inset border border-neumorphism-border text-center">
            <span className="text-slate-400 text-[10px]">MODEL CONFIDENCE</span>
            <p className="text-xl font-extrabold text-slate-200 mt-1">
              {(confidence * 100).toFixed(1)}%
            </p>
          </div>

          <div className="p-4 rounded-xl bg-bg-inset border border-neumorphism-border text-center">
            <span className="text-slate-400 text-[10px]">SPEAKER SIMILARITY</span>
            <p className="text-xl font-extrabold text-amber-400 mt-1">
              {isClonedScenario ? '22.4%' : '94.1%'}
            </p>
          </div>
        </div>

        {/* Action Controls Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-neumorphism-border">
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setShowVerifyModal(true)}
              className="neu-button px-5 py-3 rounded-xl bg-accent-blue/10 border-accent-blue/30 text-accent-blue font-bold text-xs flex items-center space-x-2 hover:bg-accent-blue/20"
            >
              <KeyRound className="w-4 h-4 text-accent-blue" />
              <span>VERIFY IDENTITY</span>
            </button>

            <button
              onClick={() => setIsMuted(!isMuted)}
              className="neu-button p-3 rounded-xl text-slate-400 hover:text-slate-200"
              title="Toggle Audio Mute"
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={handleReportIncident}
              disabled={reporting}
              className="neu-button px-4 py-3 rounded-xl bg-amber-500/10 border-amber-500/30 text-amber-400 font-bold text-xs flex items-center space-x-2 hover:bg-amber-500/20 disabled:opacity-50"
            >
              {reporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
              <span>REPORT INCIDENT</span>
            </button>

            <button
              onClick={handleDeclineCall}
              className="neu-button px-5 py-3 rounded-xl bg-rose-500/10 border-rose-500/30 text-rose-400 font-bold text-xs flex items-center space-x-2 hover:bg-rose-500/20"
            >
              <PhoneOff className="w-4 h-4 text-rose-400" />
              <span>DECLINE CALL</span>
            </button>
          </div>
        </div>
      </div>

      {/* Multi-Factor Verification Modal */}
      {showVerifyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <div className="neu-card max-w-lg w-full p-6 space-y-5 border-accent-blue/30">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-100 flex items-center space-x-2">
                <ShieldCheck className="w-5 h-5 text-accent-blue" />
                <span>Secondary Identity Verification</span>
              </h3>
              <button
                onClick={() => setShowVerifyModal(false)}
                className="text-slate-400 hover:text-slate-200 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-400">
              High risk voice cloning detected. Challenge caller using secondary multi-factor authentication.
            </p>

            {/* Verification Option Tabs */}
            <div className="flex items-center space-x-2 border-b border-neumorphism-border pb-2">
              <button
                onClick={() => setActiveVerificationTab('otp')}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold flex items-center space-x-1.5 ${
                  activeVerificationTab === 'otp'
                    ? 'bg-accent-blue/10 text-accent-blue border border-accent-blue/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>OTP CODE</span>
              </button>
              <button
                onClick={() => setActiveVerificationTab('device')}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold flex items-center space-x-1.5 ${
                  activeVerificationTab === 'device'
                    ? 'bg-accent-blue/10 text-accent-blue border border-accent-blue/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>TRUSTED DEVICE</span>
              </button>
              <button
                onClick={() => setActiveVerificationTab('speaker')}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold flex items-center space-x-1.5 ${
                  activeVerificationTab === 'speaker'
                    ? 'bg-accent-blue/10 text-accent-blue border border-accent-blue/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>SPEAKER MATCH</span>
              </button>
            </div>

            {/* Verification Content Body */}
            {activeVerificationTab === 'otp' && (
              <div className="space-y-3 font-mono text-xs">
                <label className="block text-slate-300 font-bold">Enter 6-Digit SMS OTP Code sent to executive device:</label>
                <div className="flex items-center space-x-3">
                  <input
                    type="text"
                    maxLength={6}
                    placeholder="789012"
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value)}
                    className="neu-input px-4 py-2 rounded-xl bg-bg-inset border border-neumorphism-border text-slate-100 tracking-widest text-center text-sm w-36"
                  />
                  <button
                    onClick={handleVerifyOtp}
                    className="neu-button px-4 py-2 rounded-xl bg-accent-blue/10 text-accent-blue font-bold text-xs hover:bg-accent-blue/20"
                  >
                    SUBMIT OTP
                  </button>
                </div>
              </div>
            )}

            {activeVerificationTab === 'speaker' && (
              <div className="space-y-3 font-mono text-xs">
                <p className="text-slate-300">Run 1:1 Cosine Similarity match against registered voice profile:</p>
                <button
                  onClick={handleVerifySpeaker}
                  className="neu-button w-full py-2.5 rounded-xl bg-accent-blue/10 text-accent-blue font-bold text-xs flex items-center justify-center space-x-2 hover:bg-accent-blue/20"
                >
                  <UserCheck className="w-4 h-4" />
                  <span>EXECUTE SPEAKER VOICE MATCH</span>
                </button>
              </div>
            )}

            {activeVerificationTab === 'device' && (
              <div className="space-y-3 font-mono text-xs">
                <p className="text-slate-300">Prompting hardware security passkey on enrolled mobile device...</p>
                <div className="p-3 rounded-xl bg-bg-inset border border-neumorphism-border text-center text-slate-400">
                  Waiting for push confirmation from executive device...
                </div>
              </div>
            )}

            {/* Verification Status Feedback */}
            {verificationStatus === 'PENDING' && (
              <div className="p-3 rounded-xl bg-accent-blue/10 text-accent-blue font-mono text-xs flex items-center justify-center space-x-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Evaluating Identity Challenge Response...</span>
              </div>
            )}

            {verificationStatus === 'SUCCESS' && (
              <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400 font-mono text-xs flex items-center justify-center space-x-2 font-bold">
                <CheckCircle2 className="w-4 h-4" />
                <span>IDENTITY VERIFIED SUCCESSFULLY — CALL SAFE</span>
              </div>
            )}

            {verificationStatus === 'FAILED' && (
              <div className="p-3 rounded-xl bg-rose-500/10 text-rose-400 font-mono text-xs flex items-center justify-center space-x-2 font-bold">
                <AlertTriangle className="w-4 h-4" />
                <span>IDENTITY CHALLENGE FAILED — IMPERSONATOR CONFIRMED</span>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setShowVerifyModal(false)}
                className="neu-button px-4 py-2 rounded-xl text-xs font-mono text-slate-400 hover:text-slate-200"
              >
                CLOSE
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
