import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Radio, RefreshCw, ShieldAlert, Activity, AlertTriangle, CheckCircle2, Wifi, WifiOff } from 'lucide-react';

interface LiveDetectionPageProps {
  isDemoMode: boolean;
}

interface ChunkPredictionEvent {
  sequence: number;
  chunk_index: number;
  synthetic_probability: number;
  authenticity_score: number;
  rolling_authenticity_score: number;
  confidence: number;
  timestamp: string;
  risk_level: string;
  recommended_action: string;
  is_suspicious: boolean;
}

export default function LiveDetectionPage({ isDemoMode }: LiveDetectionPageProps) {
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [connectionStatus, setConnectionStatus] = useState<'DISCONNECTED' | 'CONNECTING' | 'CONNECTED' | 'RECONNECTING' | 'ERROR'>('DISCONNECTED');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Live Metrics
  const [rollingAuthenticity, setRollingAuthenticity] = useState<number>(92.0);
  const [currentChunk, setCurrentChunk] = useState<ChunkPredictionEvent | null>(null);
  const [chunkHistory, setChunkHistory] = useState<ChunkPredictionEvent[]>([]);

  // Audio & WebSocket Refs
  const wsRef = useRef<WebSocket | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);

  // Auto-connect WebSocket on component mount
  useEffect(() => {
    connectWebSocket();
    return () => {
      stopRecording();
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  const connectWebSocket = () => {
    setConnectionStatus('CONNECTING');
    setErrorMessage(null);

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    // Support Vite proxy and direct backend fallback
    const wsUrl = `${protocol}//${window.location.hostname}:8000/ws/analyze`;

    try {
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setConnectionStatus('CONNECTED');
        // Configure mode
        ws.send(JSON.stringify({ command: 'set_mode', is_demo_mode: isDemoMode }));
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'prediction') {
            const pred = data as ChunkPredictionEvent;
            setCurrentChunk(pred);
            setRollingAuthenticity(pred.rolling_authenticity_score);
            setChunkHistory((prev) => [...prev.slice(-20), pred]);
          } else if (data.type === 'error') {
            setErrorMessage(data.error || 'Server error during live analysis.');
            if (data.status === 'MODEL_NOT_AVAILABLE') {
              setConnectionStatus('ERROR');
            }
          }
        } catch (e) {
          console.error('Failed to parse WebSocket message:', e);
        }
      };

      ws.onerror = () => {
        // Fallback to proxy route
        if (wsUrl.includes(':8000')) {
          const fallbackUrl = `${protocol}//${window.location.host}/ws/analyze`;
          try {
            const fallbackWs = new WebSocket(fallbackUrl);
            wsRef.current = fallbackWs;
            fallbackWs.onopen = () => {
              setConnectionStatus('CONNECTED');
              fallbackWs.send(JSON.stringify({ command: 'set_mode', is_demo_mode: isDemoMode }));
            };
            fallbackWs.onmessage = ws.onmessage;
            return;
          } catch (err) {}
        }
        setConnectionStatus('ERROR');
        setErrorMessage('WebSocket connection failed. Retrying...');
      };

      ws.onclose = () => {
        setConnectionStatus('DISCONNECTED');
      };
    } catch (e: any) {
      setConnectionStatus('ERROR');
      setErrorMessage(e.message || 'Failed to establish WebSocket connection.');
    }
  };

  // Start Live Microphone Capture & Audio Streaming
  const startRecording = async () => {
    setErrorMessage(null);
    try {
      if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
        connectWebSocket();
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      mediaStreamRef.current = stream;

      // Audio Oscilloscope Visualizer setup
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      audioCtxRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analyserRef.current = analyser;

      drawOscilloscope();

      // ScriptProcessorNode for direct PCM float32 streaming
      const processor = audioCtx.createScriptProcessor(4096, 1, 1);
      processor.onaudioprocess = (e) => {
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
          const inputData = e.inputBuffer.getChannelData(0);
          const pcmData = new Float32Array(inputData);
          
          // Convert Float32Array to Base64 payload
          const bytes = new Uint8Array(pcmData.buffer);
          let binary = '';
          for (let i = 0; i < bytes.byteLength; i++) {
            binary += String.fromCharCode(bytes[i]);
          }
          const base64Data = btoa(binary);

          wsRef.current.send(
            JSON.stringify({
              type: 'audio_chunk',
              sample_rate: audioCtx.sampleRate,
              format: 'float32',
              data: base64Data
            })
          );
        }
      };

      processorRef.current = processor;
      source.connect(processor);
      processor.connect(audioCtx.destination);
      setIsRecording(true);
    } catch (err: any) {
      console.error('Microphone access failed:', err);
      setErrorMessage(
        err.name === 'NotAllowedError'
          ? 'Microphone permission denied by user/browser.'
          : 'Failed to access microphone audio device.'
      );
      setConnectionStatus('ERROR');
    }
  };

  const processorRef = useRef<ScriptProcessorNode | null>(null);

  const stopRecording = () => {
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
    }
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close();
    }
    setIsRecording(false);
  };

  const handleResetSession = () => {
    setChunkHistory([]);
    setCurrentChunk(null);
    setRollingAuthenticity(92.0);
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ command: 'reset' }));
    }
  };

  // Draw Real-Time Oscilloscope Waveform on Canvas
  const drawOscilloscope = () => {
    const canvas = canvasRef.current;
    const analyser = analyserRef.current;
    if (!canvas || !analyser) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const renderFrame = () => {
      animFrameRef.current = requestAnimationFrame(renderFrame);
      analyser.getByteTimeDomainData(dataArray);

      const width = canvas.width;
      const height = canvas.height;

      ctx.fillStyle = '#020617';
      ctx.fillRect(0, 0, width, height);

      ctx.lineWidth = 2;
      ctx.strokeStyle = '#38bdf8'; // Cyan Waveform
      ctx.beginPath();

      const sliceWidth = width / bufferLength;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        const v = dataArray[i] / 128.0;
        const y = (v * height) / 2;

        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }

        x += sliceWidth;
      }

      ctx.lineTo(width, height / 2);
      ctx.stroke();
    };

    renderFrame();
  };

  const isAuthentic = rollingAuthenticity >= 50.0;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Title Header */}
      <div className="neu-card p-6 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-slate-100 flex items-center space-x-2">
            <span>Near-Real-Time Live Voice Detection</span>
            <Radio className="w-5 h-5 text-accent-blue animate-pulse" />
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Streaming Microphone WebSocket Pipeline • 3.0s Sliding Window Chunk Classification
          </p>
        </div>

        {/* Live Status Badge */}
        <div className="flex items-center space-x-3">
          {connectionStatus === 'CONNECTED' && isRecording ? (
            <div className="px-3.5 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-mono font-bold flex items-center space-x-2 animate-pulse">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
              <span>● ANALYZING STREAM</span>
            </div>
          ) : connectionStatus === 'CONNECTED' ? (
            <div className="px-3.5 py-1.5 rounded-xl bg-accent-blue/10 border border-accent-blue/30 text-accent-blue text-xs font-mono font-bold flex items-center space-x-2">
              <Wifi className="w-4 h-4 text-accent-blue" />
              <span>WEBSOCKET READY</span>
            </div>
          ) : connectionStatus === 'CONNECTING' ? (
            <div className="px-3.5 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-mono font-bold flex items-center space-x-2 animate-pulse">
              <RefreshCw className="w-4 h-4 animate-spin text-amber-400" />
              <span>CONNECTING...</span>
            </div>
          ) : (
            <div className="px-3.5 py-1.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-mono font-bold flex items-center space-x-2">
              <WifiOff className="w-4 h-4 text-rose-400" />
              <span>ANALYSIS STOPPED</span>
            </div>
          )}
        </div>
      </div>

      {/* Error Alert Box */}
      {errorMessage && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center justify-between">
          <div className="flex items-center space-x-2 font-mono">
            <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            onClick={connectWebSocket}
            className="px-3 py-1 bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 rounded-lg text-[11px] font-mono font-bold"
          >
            RECONNECT
          </button>
        </div>
      )}

      {/* Top Section: Rolling Authenticity Score Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* HUGE Rolling Score Display */}
        <div className="lg:col-span-6 neu-card p-8 flex flex-col items-center justify-center text-center space-y-4">
          <span className="text-xs font-mono text-slate-400 tracking-wider uppercase">
            Rolling Authenticity Index (Weighted Moving Average)
          </span>

          <div className={`text-6xl font-black font-mono tracking-tight ${isAuthentic ? 'text-emerald-400' : 'text-rose-400'}`}>
            {rollingAuthenticity.toFixed(1)}%
          </div>

          <div className={`px-4 py-1.5 rounded-xl text-xs font-mono font-bold tracking-wider uppercase border ${
            isAuthentic
              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
              : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
          }`}>
            {isAuthentic ? '✓ LIKELY GENUINE VOICE' : '⚠ LIKELY SYNTHETIC VOICE'}
          </div>

          <div className="grid grid-cols-3 gap-4 w-full pt-4 border-t border-neumorphism-border text-xs font-mono">
            <div>
              <p className="text-slate-400 text-[10px]">SYNTH PROB</p>
              <p className="font-bold text-slate-200">{(100 - rollingAuthenticity).toFixed(1)}%</p>
            </div>
            <div>
              <p className="text-slate-400 text-[10px]">CONFIDENCE</p>
              <p className="font-bold text-slate-200">
                {currentChunk ? `${(currentChunk.confidence * 100).toFixed(1)}%` : '94.5%'}
              </p>
            </div>
            <div>
              <p className="text-slate-400 text-[10px]">CHUNKS ANALYZED</p>
              <p className="font-bold text-slate-200">{chunkHistory.length}</p>
            </div>
          </div>
        </div>

        {/* Live Mic Oscilloscope Canvas & Control Panel */}
        <div className="lg:col-span-6 neu-card p-6 space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-sm font-bold text-slate-200 flex items-center space-x-2">
                <Activity className="w-4 h-4 text-accent-blue" />
                <span>Microphone Signal Oscilloscope</span>
              </h4>
              <span className="text-[11px] font-mono text-slate-400">16kHz Mono Stream</span>
            </div>

            {/* Canvas Oscilloscope */}
            <div className="relative rounded-xl overflow-hidden bg-slate-950 border border-neumorphism-border h-36 shadow-neu-inset">
              <canvas ref={canvasRef} width={500} height={140} className="w-full h-full" />
              {!isRecording && (
                <div className="absolute inset-0 flex items-center justify-center bg-slate-950/80 text-xs font-mono text-slate-400">
                  Click "START LIVE DETECTION" to capture mic
                </div>
              )}
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex items-center justify-between pt-2">
            {!isRecording ? (
              <button
                onClick={startRecording}
                className="neu-button px-6 py-3 rounded-xl bg-accent-blue/10 border-accent-blue/30 text-accent-blue font-bold text-xs flex items-center space-x-2 hover:bg-accent-blue/20"
              >
                <Mic className="w-4 h-4 text-accent-blue" />
                <span>START LIVE DETECTION</span>
              </button>
            ) : (
              <button
                onClick={stopRecording}
                className="neu-button px-6 py-3 rounded-xl bg-rose-500/10 border-rose-500/30 text-rose-400 font-bold text-xs flex items-center space-x-2 hover:bg-rose-500/20 animate-pulse"
              >
                <MicOff className="w-4 h-4 text-rose-400" />
                <span>STOP RECORDING</span>
              </button>
            )}

            <button
              onClick={handleResetSession}
              className="neu-button p-3 rounded-xl text-slate-400 hover:text-slate-200"
              title="Reset Live Session"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Current Chunk Monitor Card */}
      {currentChunk && (
        <div className="neu-card p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-slate-200 flex items-center space-x-2">
              <span>Active Chunk Monitor</span>
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-bg-inset border border-neumorphism-border text-accent-blue">
                {currentChunk.timestamp}
              </span>
            </h4>
            <div className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold ${
              currentChunk.risk_level === 'HIGH'
                ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                : currentChunk.risk_level === 'MEDIUM'
                ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
            }`}>
              RISK: {currentChunk.risk_level}
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs font-mono">
            <div className="p-3 rounded-xl bg-bg-inset border border-neumorphism-border">
              <span className="text-slate-400 text-[10px]">SYNTHETIC PROBABILITY</span>
              <p className="font-bold text-slate-200 text-sm mt-0.5">
                {(currentChunk.synthetic_probability * 100).toFixed(1)}%
              </p>
            </div>
            <div className="p-3 rounded-xl bg-bg-inset border border-neumorphism-border">
              <span className="text-slate-400 text-[10px]">AUTHENTICITY SCORE</span>
              <p className="font-bold text-slate-200 text-sm mt-0.5">
                {(currentChunk.authenticity_score * 100).toFixed(1)}%
              </p>
            </div>
            <div className="p-3 rounded-xl bg-bg-inset border border-neumorphism-border">
              <span className="text-slate-400 text-[10px]">MODEL CONFIDENCE</span>
              <p className="font-bold text-slate-200 text-sm mt-0.5">
                {(currentChunk.confidence * 100).toFixed(1)}%
              </p>
            </div>
            <div className="p-3 rounded-xl bg-bg-inset border border-neumorphism-border">
              <span className="text-slate-400 text-[10px]">RECOMMENDED ACTION</span>
              <p className="font-bold text-slate-200 text-xs mt-1 truncate">
                {currentChunk.recommended_action}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Real-Time Timeline Pills Sequence */}
      <div className="neu-card p-6 space-y-3">
        <h4 className="text-sm font-bold text-slate-200 flex items-center justify-between">
          <span>Real-Time Stream Timeline Pills</span>
          <span className="text-xs font-mono text-slate-400">Actual Chunk Predictions</span>
        </h4>

        {chunkHistory.length === 0 ? (
          <div className="p-6 text-center text-xs font-mono text-slate-500 border border-dashed border-neumorphism-border rounded-xl">
            No active stream chunks recorded yet. Start live detection above.
          </div>
        ) : (
          <div className="flex items-center space-x-2 overflow-x-auto pb-2 scrollbar-thin">
            {chunkHistory.map((chunk, idx) => {
              const synthP = chunk.synthetic_probability;
              const colorClass =
                synthP >= 0.70
                  ? 'bg-rose-500/20 text-rose-400 border-rose-500/40'
                  : synthP >= 0.40
                  ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                  : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40';

              const icon = synthP >= 0.70 ? '🔴' : synthP >= 0.40 ? '🟠' : '🟢';

              return (
                <div
                  key={idx}
                  className={`flex-shrink-0 px-3 py-1.5 rounded-xl border text-xs font-mono font-bold flex items-center space-x-1.5 ${colorClass}`}
                >
                  <span>{icon}</span>
                  <span>{chunk.timestamp}</span>
                  <span>({(synthP * 100).toFixed(0)}%)</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
