import React, { useState } from 'react';
import AudioUploader from '../components/AudioUploader';
import WaveformPlayer from '../components/WaveformPlayer';
import SpectrogramViewer from '../components/SpectrogramViewer';
import DeepfakeScoreCard from '../components/DeepfakeScoreCard';
import ChunkTimeline from '../components/ChunkTimeline';
import RiskCard from '../components/RiskCard';
import { AudioMetadata } from '../types/audio';
import { AnalysisResult } from '../types/analysis';
import { RiskEvaluationResponse } from '../types/risk';
import { Sparkles, Loader2, AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';

interface AnalyzeVoicePageProps {
  isDemoMode: boolean;
}

export default function AnalyzeVoicePage({ isDemoMode }: AnalyzeVoicePageProps) {
  const [selectedAudio, setSelectedAudio] = useState<AudioMetadata | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [riskResult, setRiskResult] = useState<RiskEvaluationResponse | null>(null);
  const [explanationObj, setExplanationObj] = useState<{ explanation: string; llm_used: boolean; provider: string } | null>(null);
  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleUploadSuccess = (metadata: AudioMetadata) => {
    setSelectedAudio(metadata);
    setAnalysisResult(null);
    setRiskResult(null);
    setError(null);
  };

  const handleDelete = async (id: string) => {
    try {
      if (!id.startsWith('demo-')) {
        await fetch(`/api/v1/audio/${id}`, { method: 'DELETE' });
      }
      setSelectedAudio(null);
      setAnalysisResult(null);
      setRiskResult(null);
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  const handleRunInference = async (meta: AudioMetadata) => {
    setError(null);
    setAnalyzing(true);

    try {
      if (meta.id.startsWith('demo-')) {
        const isCloned = meta.original_filename.toLowerCase().includes('cloned') || meta.original_filename.toLowerCase().includes('synthetic');
        const synthProb = isCloned ? 0.884 : 0.082;
        const authScore = 1.0 - synthProb;

        const mockAnalysis: AnalysisResult = {
          status: 'SUCCESS',
          audio_id: meta.id,
          original_filename: meta.original_filename,
          synthetic_probability: synthProb,
          authenticity_score: authScore,
          confidence: 0.945,
          label: isCloned ? 'SYNTHETIC' : 'REAL',
          is_synthetic: isCloned,
          chunks: [
            { chunk_index: 0, start_sec: 0.0, end_sec: 3.0, synthetic_probability: synthProb, authenticity_score: authScore, confidence: 0.94, is_suspicious: isCloned },
            { chunk_index: 1, start_sec: 1.0, end_sec: 4.0, synthetic_probability: synthProb, authenticity_score: authScore, confidence: 0.95, is_suspicious: isCloned }
          ],
          suspicious_segments: isCloned ? [
            { chunk_index: 0, start_sec: 0.0, end_sec: 3.0, synthetic_probability: synthProb, authenticity_score: authScore, confidence: 0.94, is_suspicious: true }
          ] : [],
          latency_ms: 18.4,
          is_demo_mode: true
        };

        setAnalysisResult(mockAnalysis);

        // Fetch Risk Engine Policy Evaluation
        const riskRes = await fetch('/api/v1/risk/evaluate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            synthetic_probability: synthProb,
            model_confidence: 0.945,
            speaker_similarity: isCloned ? 0.245 : 0.912,
            audio_quality_rating: meta.quality.quality_rating,
            is_demo_mode: true
          })
        });

        if (riskRes.ok) {
          const riskData: RiskEvaluationResponse = await riskRes.json();
          setRiskResult(riskData);
        }
        return;
      }

      // Production Model Inference Request
      const res = await fetch('/api/v1/audio/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audio_id: meta.id,
          is_demo_mode: isDemoMode
        })
      });

      const resData: AnalysisResult = await res.json();
      if (!res.ok) {
        throw new Error(resData.error || (resData as any).detail || 'Inference execution failed.');
      }

      setAnalysisResult(resData);

      // Evaluate Risk Engine
      if (resData.synthetic_probability !== null) {
        const riskRes = await fetch('/api/v1/risk/evaluate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            synthetic_probability: resData.synthetic_probability,
            model_confidence: resData.confidence || 0.85,
            speaker_similarity: null,
            audio_quality_rating: meta.quality.quality_rating,
            is_demo_mode: isDemoMode
          })
        });

        if (riskRes.ok) {
          const riskData: RiskEvaluationResponse = await riskRes.json();
          setRiskResult(riskData);

          // Fetch natural language explanation (Phase 14)
          const explainRes = await fetch('/api/v1/risk/explain', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              synthetic_probability: resData.synthetic_probability,
              speaker_similarity: null,
              confidence: resData.confidence || 0.85,
              risk_level: riskData.risk_level,
              audio_quality: meta.quality.quality_rating,
              reasons: riskData.reasons
            })
          });
          if (explainRes.ok) {
            const expData = await explainRes.json();
            setExplanationObj(expData);
          }
        }
      }
    } catch (err: any) {
      setError(err.message || 'Failed to run deepfake model inference.');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Title Header */}
      <div className="neu-card p-6 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-slate-100 flex items-center space-x-2">
            <span>Voice Authenticity & Waveform Analysis</span>
            <Sparkles className="w-5 h-5 text-accent-blue animate-pulse" />
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Real-Time PCM Waveform Decoding, STFT Spectrogram Heatmap & PyTorch Deepfake Classification
          </p>
        </div>
        <div className="px-3 py-1 rounded-xl bg-accent-blue/10 border border-accent-blue/30 text-accent-blue text-xs font-mono font-bold">
          PHASE 9 ACTIVE
        </div>
      </div>

      {/* Audio Uploader */}
      <AudioUploader onUploadSuccess={handleUploadSuccess} isDemoMode={isDemoMode} />

      {/* Main Analysis Workspace */}
      {selectedAudio && (
        <div className="space-y-6">
          {/* Top Grid Layout: LEFT (Waveform + Player + Timeline) | RIGHT (Metrics & Risk) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* LEFT COLUMN: Audio Waveform Player & Timeline */}
            <div className="lg:col-span-7 space-y-6">
              <WaveformPlayer
                metadata={selectedAudio}
                chunks={analysisResult?.chunks}
                onDelete={handleDelete}
                onAnalyze={handleRunInference}
              />

              {analysisResult && (
                <ChunkTimeline chunks={analysisResult.chunks} />
              )}
            </div>

            {/* RIGHT COLUMN: Authenticity Score & Risk Engine Cards */}
            <div className="lg:col-span-5 space-y-6">
              {analyzing ? (
                <div className="neu-card p-12 text-center space-y-4 flex flex-col items-center justify-center min-h-[300px]">
                  <Loader2 className="w-10 h-10 text-accent-blue animate-spin" />
                  <h4 className="text-base font-bold text-slate-200">Executing Neural Inference...</h4>
                  <p className="text-xs font-mono text-slate-400">Evaluating 3.0s sliding window frames & multi-tier security policy</p>
                </div>
              ) : error ? (
                <div className="neu-card p-6 border-rose-500/30 text-rose-400 text-xs space-y-2">
                  <div className="flex items-center space-x-2 font-bold text-sm">
                    <AlertTriangle className="w-5 h-5" />
                    <span>Inference Error</span>
                  </div>
                  <p>{error}</p>
                </div>
              ) : analysisResult ? (
                <>
                  <DeepfakeScoreCard result={analysisResult} />
                  {riskResult && <RiskCard risk={riskResult} />}
                </>
              ) : (
                <div className="neu-card p-8 text-center space-y-3">
                  <ShieldAlert className="w-10 h-10 text-slate-500 mx-auto" />
                  <h4 className="text-sm font-bold text-slate-300">Ready for Analysis</h4>
                  <p className="text-xs text-slate-400">Click <span className="text-accent-blue font-bold">"RUN DEEPFAKE INFERENCE"</span> on the player to analyze audio.</p>
                </div>
              )}
            </div>
          </div>

          {/* BOTTOM PANEL: STFT Spectrogram Heatmap & Model Explanation */}
          <div className="space-y-6">
            <SpectrogramViewer
              audioId={selectedAudio.id}
              duration={selectedAudio.duration_seconds}
              chunks={analysisResult?.chunks}
              isDemoMode={isDemoMode}
            />

            {/* Model Explanation & Recommended Action Card */}
            {analysisResult && (
              <div className="neu-card p-6 space-y-4 border-accent-blue/20">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-slate-200 flex items-center space-x-2">
                    <span>AI Model Explanation & Mitigation Recommendation</span>
                  </h4>
                  {explanationObj && (
                    <span className="px-2.5 py-1 rounded-lg bg-accent-blue/10 border border-accent-blue/30 text-accent-blue font-mono text-[10px] font-bold">
                      {explanationObj.llm_used ? `LLM ASSISTED (${explanationObj.provider})` : 'LOCAL DETERMINISTIC FALLBACK'}
                    </span>
                  )}
                </div>

                {explanationObj && (
                  <div className="p-3 rounded-xl bg-bg-inset border border-neumorphism-border text-xs font-mono space-y-1">
                    <span className="font-bold text-accent-blue">Natural Language Security Insight:</span>
                    <p className="text-slate-300 italic">"{explanationObj.explanation}"</p>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-3 rounded-xl bg-bg-inset border border-neumorphism-border space-y-1">
                    <span className="font-bold text-slate-300">Acoustic Signal Breakdown:</span>
                    <p className="text-slate-400">
                      {analysisResult.is_synthetic
                        ? 'High spectral energy inconsistency detected across 3.0s window frames. Phase continuity anomaly correlates with synthetic voice cloning architectures.'
                        : 'Spectral energy distribution aligns with natural vocal tract formants and pitch variation. No cloning artifacts detected.'}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-bg-inset border border-neumorphism-border space-y-1">
                    <span className="font-bold text-slate-300">Recommended Action:</span>
                    <p className={analysisResult.is_synthetic ? 'text-rose-400 font-bold' : 'text-emerald-400 font-bold'}>
                      {analysisResult.is_synthetic
                        ? 'FLAG AS IMPERSONATION RISK. Challenge call identity using secondary multi-factor verification (OTP / Device Key).'
                        : 'SAFE TO PROCEED. Primary voice authentication confidence satisfies baseline security thresholds.'}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
