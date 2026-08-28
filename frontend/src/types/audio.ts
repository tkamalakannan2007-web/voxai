export interface AudioQualityMetrics {
  rms: number;
  snr_db_estimate: number;
  clipping_ratio: number;
  silence_ratio: number;
  quality_rating: 'GOOD' | 'FAIR' | 'POOR';
  can_confidently_analyze: boolean;
  warning_message?: string;
}

export interface AudioMetadata {
  id: string;
  original_filename: string;
  stored_filename: string;
  file_size_bytes: number;
  format: string;
  duration_seconds: number;
  sample_rate: number;
  channels: number;
  audio_url: string;
  quality: AudioQualityMetrics;
  created_at: string;
}

export interface AudioUploadResponse {
  success: boolean;
  message: string;
  data: AudioMetadata;
}
