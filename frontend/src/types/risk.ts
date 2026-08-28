export interface RiskEvaluationResponse {
  risk_score: number;
  risk_level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  recommended_action: string;
  reasons: string[];
  synthetic_probability: number;
  model_confidence: number;
  speaker_similarity: number | null;
  audio_quality_rating: string;
  is_demo_mode: boolean;
}
