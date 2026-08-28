export interface VoiceProfile {
  speaker_id: string;
  name: string;
  role: string;
  sample_rate: number;
  enrolled_at: string;
}

export interface SpeakerVerifyResponse {
  status: string;
  speaker_id: string;
  speaker_name: string;
  speaker_role?: string;
  similarity_score: number;
  match_status: 'MATCH' | 'MISMATCH' | 'UNKNOWN_SPEAKER';
  is_match: boolean;
  confidence: number;
}
