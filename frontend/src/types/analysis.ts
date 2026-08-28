export interface ChunkPrediction {
  chunk_index: number;
  start_sec: number;
  end_sec: number;
  synthetic_probability: number;
  authenticity_score: number;
  confidence: number;
  is_suspicious: boolean;
}

export interface AnalysisResult {
  status: string;
  audio_id: string;
  original_filename: string;
  synthetic_probability: number | null;
  authenticity_score: number | null;
  confidence: number | null;
  label: 'REAL' | 'SYNTHETIC' | 'UNCERTAIN' | 'MODEL NOT AVAILABLE';
  is_synthetic: boolean | null;
  chunks: ChunkPrediction[];
  suspicious_segments: ChunkPrediction[];
  latency_ms: number;
  is_demo_mode: boolean;
  error?: string;
}

export interface ModelStatus {
  status: string;
  architecture: string;
  device: string;
  is_loaded: boolean;
  sample_rate: number;
  pytorch_version: string;
}
