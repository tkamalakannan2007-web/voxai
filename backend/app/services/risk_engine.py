from typing import Dict, Any, List, Optional
from app.config import settings

class RiskEngine:
    """
    Transparent Security Risk Decision Engine for VoxShield AI.
    Synthesizes synthetic voice probability, speaker identity similarity,
    model confidence, and audio quality metrics into an actionable risk score.
    """

    def evaluate(
        self,
        synthetic_probability: float,
        model_confidence: float,
        speaker_similarity: Optional[float] = None,
        audio_quality_rating: str = "GOOD",
        is_demo_mode: bool = False
    ) -> Dict[str, Any]:
        
        reasons: List[str] = []

        # 1. Base Deepfake Risk Calculation (0.0 to 70.0)
        base_risk = synthetic_probability * 70.0
        reasons.append(f"Synthetic Voice Probability: {round(synthetic_probability * 100, 1)}%")

        # 2. Speaker Similarity & Mismatch Penalty (0.0 to 30.0)
        speaker_penalty = 0.0
        if speaker_similarity is not None:
            reasons.append(f"Speaker Identity Similarity: {round(speaker_similarity * 100, 1)}% (Ref threshold: 72.0%)")
            if speaker_similarity < 0.72:
                mismatch_diff = 0.72 - speaker_similarity
                speaker_penalty = min(30.0, mismatch_diff * 40.0)
                reasons.append(f"Speaker Identity Mismatch Penalty (+{round(speaker_penalty, 1)} risk pts)")
            else:
                reasons.append("Speaker Identity Match confirmed")
        else:
            reasons.append("No reference speaker specified for identity comparison")

        # 3. Audio Quality Assessment
        if audio_quality_rating == "POOR":
            reasons.append("POOR audio quality detected: Reduced decision confidence applied")
        elif audio_quality_rating == "FAIR":
            reasons.append("FAIR audio quality detected: Minor background noise present")
        else:
            reasons.append("GOOD audio quality: High signal reliability")

        # 4. Total Risk Score Calculation (0.0 to 100.0)
        raw_score = base_risk + speaker_penalty
        
        # High Confidence Amplifier
        if model_confidence >= 0.85 and synthetic_probability >= 0.75:
            raw_score += 5.0
            reasons.append("High model confidence amplifier (+5.0 risk pts)")

        final_risk_score = round(max(0.0, min(100.0, raw_score)), 1)

        # 5. Determine Risk Level & Recommended Action
        if final_risk_score >= 85.0 or (synthetic_probability >= 0.85 and (speaker_similarity is not None and speaker_similarity < 0.5)):
            risk_level = "CRITICAL"
            recommended_action = "BLOCK - Confirmed Voice Clone Attack; terminate session and log incident"
        elif final_risk_score >= 65.0 or synthetic_probability >= 0.70:
            risk_level = "HIGH"
            recommended_action = "ALERT - Voice impersonation attack detected; challenge or verify identity"
        elif final_risk_score >= 35.0 or synthetic_probability >= 0.40:
            risk_level = "MEDIUM"
            recommended_action = "VERIFY - Request additional identity confirmation / OTP"
        else:
            risk_level = "LOW"
            recommended_action = "ALLOW - Communication safe"

        return {
            "risk_score": final_risk_score,
            "risk_level": risk_level,
            "recommended_action": recommended_action,
            "reasons": reasons,
            "synthetic_probability": round(synthetic_probability, 4),
            "model_confidence": round(model_confidence, 4),
            "speaker_similarity": round(speaker_similarity, 4) if speaker_similarity is not None else None,
            "audio_quality_rating": audio_quality_rating,
            "is_demo_mode": is_demo_mode
        }

risk_engine = RiskEngine()
