import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, RotateCcw, Trash2, Volume2, VolumeX, ShieldCheck, AlertTriangle } from 'lucide-react';
import { AudioMetadata } from '../types/audio';

interface AudioPlayerProps {
  metadata: AudioMetadata;
  onDelete?: (id: string) => void;
  onAnalyze?: (metadata: AudioMetadata) => void;
}

export default function AudioPlayer({ metadata, onDelete, onAnalyze }: AudioPlayerProps) {
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(metadata.duration_seconds || 0);
  const [volume, setVolume] = useState<number>(0.8);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
      if (audioRef.current.duration) {
        setDuration(audioRef.current.duration);
      }
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTime = parseFloat(e.target.value);
    setCurrentTime(newTime);
    if (audioRef.current) {
      audioRef.current.currentTime = newTime;
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const qualityColor =
    metadata.quality.quality_rating === 'GOOD'
      ? 'text-emerald-400 border-emerald-400/30 bg-emerald-400/10'
      : metadata.quality.quality_rating === 'FAIR'
      ? 'text-amber-400 border-amber-400/30 bg-amber-400/10'
      : 'text-rose-400 border-rose-400/30 bg-rose-400/10';

  return (
    <div className="neu-card p-6 space-y-5">
      {/* Header Info */}
      <div className="flex items-start justify-between">
        <div>
          <h4 className="font-bold text-base text-slate-100 flex items-center space-x-2">
            <span className="truncate max-w-md">{metadata.original_filename}</span>
          </h4>
          <div className="flex items-center space-x-3 text-xs text-slate-400 font-mono mt-1">
            <span>Format: {metadata.format}</span>
            <span>•</span>
            <span>SR: {metadata.sample_rate} Hz</span>
            <span>•</span>
            <span>Channels: {metadata.channels} (Mono Normalized)</span>
            <span>•</span>
            <span>Size: {(metadata.file_size_bytes / 1024).toFixed(1)} KB</span>
          </div>
        </div>

        {/* Quality Rating Badge */}
        <div className={`px-3 py-1.5 rounded-xl border text-xs font-bold font-mono flex items-center space-x-1.5 ${qualityColor}`}>
          {metadata.quality.can_confidently_analyze ? (
            <ShieldCheck className="w-4 h-4" />
          ) : (
            <AlertTriangle className="w-4 h-4" />
          )}
          <span>QUALITY: {metadata.quality.quality_rating}</span>
        </div>
      </div>

      {/* Quality Alert if Warning Present */}
      {metadata.quality.warning_message && (
        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs flex items-center space-x-2">
          <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0" />
          <span>{metadata.quality.warning_message}</span>
        </div>
      )}

      {/* Hidden Native Audio Element */}
      <audio
        ref={audioRef}
        src={metadata.audio_url || undefined}
        onTimeUpdate={handleTimeUpdate}
        onEnded={() => setIsPlaying(false)}
      />

      {/* Controls Bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
          <span>{formatTime(currentTime)}</span>
          <span>{formatTime(duration)}</span>
        </div>

        {/* Timeline Seek Slider */}
        <input
          type="range"
          min="0"
          max={duration || 100}
          step="0.05"
          value={currentTime}
          onChange={handleSeek}
          className="w-full h-2 bg-bg-inset rounded-lg appearance-none cursor-pointer accent-accent-blue shadow-neu-inset"
        />
      </div>

      {/* Player Action Toolbar */}
      <div className="flex items-center justify-between pt-2">
        <div className="flex items-center space-x-3">
          <button
            onClick={togglePlay}
            className="neu-button p-3 rounded-xl text-slate-100 hover:text-accent-blue focus:outline-none"
          >
            {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 text-accent-blue fill-accent-blue" />}
          </button>

          <button
            onClick={() => {
              if (audioRef.current) audioRef.current.currentTime = 0;
            }}
            className="neu-button p-3 rounded-xl text-slate-400 hover:text-slate-200"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {/* Volume Control */}
          <div className="flex items-center space-x-2 bg-bg-inset px-3 py-2 rounded-xl border border-neumorphism-border shadow-neu-inset">
            <button onClick={() => setIsMuted(!isMuted)} className="text-slate-400 hover:text-slate-200">
              {isMuted || volume === 0 ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={isMuted ? 0 : volume}
              onChange={(e) => {
                setVolume(parseFloat(e.target.value));
                setIsMuted(false);
              }}
              className="w-16 h-1.5 bg-bg-main rounded appearance-none cursor-pointer accent-accent-blue"
            />
          </div>
        </div>

        <div className="flex items-center space-x-3">
          {onAnalyze && (
            <button
              onClick={() => onAnalyze(metadata)}
              className="neu-button px-5 py-2.5 rounded-xl bg-accent-blue/10 border-accent-blue/30 text-accent-blue font-bold text-xs flex items-center space-x-2 hover:bg-accent-blue/20"
            >
              <span>RUN DEEPFAKE INFERENCE</span>
            </button>
          )}

          {onDelete && (
            <button
              onClick={() => onDelete(metadata.id)}
              className="neu-button p-2.5 rounded-xl text-rose-400 hover:bg-rose-500/10 hover:border-rose-500/30"
              title="Delete audio file"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
