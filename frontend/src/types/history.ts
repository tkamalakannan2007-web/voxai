export interface DetectionRecord {
  id: string;
  timestamp: string;
  original_filename: string;
  stored_filename: string;
  format: string;
  duration_seconds: number;
  sample_rate: number;
  synthetic_probability: number | null;
  authenticity_score: number | null;
  confidence_score: number | null;
  speaker_similarity: number | null;
  risk_score: number;
  risk_level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: string;
  reasons: string[];
  audio_url: string;
  is_demo_mode: boolean;
}

export interface IncidentRecord {
  id: string;
  timestamp: string;
  detection_id?: string;
  risk_level: 'HIGH' | 'CRITICAL';
  synthetic_probability: number;
  speaker_similarity: number | null;
  confidence: number;
  source: string;
  audio_reference: string;
  status: 'OPEN' | 'UNDER_REVIEW' | 'VERIFIED' | 'DISMISSED' | 'BLOCKED';
  reasons: string[];
  recommended_action: string;
}
