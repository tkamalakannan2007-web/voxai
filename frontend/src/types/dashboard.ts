export interface RiskDistributionItem {
  name: string;
  value: number;
  color: string;
}

export interface RecentIncidentItem {
  id: string;
  timestamp: string;
  risk_level: string;
  synthetic_probability: number;
  speaker_similarity: number | null;
  source: string;
  audio_reference: string;
  status: string;
  recommended_action: string;
  reasons: string[];
}

export interface DashboardStats {
  status: string;
  total_analyses: number;
  high_risk_count: number;
  medium_risk_count: number;
  low_risk_count: number;
  average_authenticity: number;
  average_risk_score: number;
  risk_distribution: RiskDistributionItem[];
  recent_incidents: RecentIncidentItem[];
  model_health: any;
}
