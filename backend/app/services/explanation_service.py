import os
import json
import httpx
from typing import Dict, Any, List, Optional
from app.config import settings

class ExplanationService:
    """
    Service for generating natural language explanations of deepfake metrics and security risk policies.
    Operates deterministically by default; optionally queries external LLM providers if configured.
    """

    def __init__(self):
        self.llm_provider = os.getenv("LLM_PROVIDER", settings.LLM_PROVIDER or "none").lower()
        self.llm_api_key = os.getenv("LLM_API_KEY", settings.LLM_API_KEY or "")

    async def explain_risk(
        self,
        synthetic_probability: float,
        speaker_similarity: Optional[float],
        confidence: float,
        risk_level: str,
        audio_quality: str,
        reasons: List[str]
    ) -> Dict[str, Any]:
        """
        Generate explanation object containing natural language text, llm_used boolean, and provider badge.
        """
        # Fallback to local deterministic templates if LLM is disabled or missing API key
        if self.llm_provider in ["none", "", "disabled"] or not self.llm_api_key:
            return {
                "explanation": self.generate_fallback_explanation(
                    synthetic_probability, speaker_similarity, confidence, risk_level, audio_quality, reasons
                ),
                "llm_used": False,
                "provider": "LOCAL_DETERMINISTIC_FALLBACK"
            }

        # Attempt external LLM query with short timeout (3.0s max)
        try:
            explanation_text = await self._query_llm_provider(
                synthetic_probability, speaker_similarity, confidence, risk_level, audio_quality, reasons
            )
            return {
                "explanation": explanation_text,
                "llm_used": True,
                "provider": self.llm_provider.upper()
            }
        except Exception as e:
            # Silent fallback on timeout or API error (Requirement 19.1)
            return {
                "explanation": self.generate_fallback_explanation(
                    synthetic_probability, speaker_similarity, confidence, risk_level, audio_quality, reasons
                ),
                "llm_used": False,
                "provider": "LOCAL_DETERMINISTIC_FALLBACK",
                "fallback_reason": str(e)
            }

    def generate_fallback_explanation(
        self,
        synthetic_probability: float,
        speaker_similarity: Optional[float],
        confidence: float,
        risk_level: str,
        audio_quality: str,
        reasons: List[str]
    ) -> str:
        """
        Deterministic, rule-based template generator (Section 19.1 Requirement).
        Enforces strict anti-hallucination phrasing starting with 'Based on the model results...'.
        """
        synth_pct = round(synthetic_probability * 100, 1)
        conf_pct = round(confidence * 100, 1)
        sim_pct = round(speaker_similarity * 100, 1) if speaker_similarity is not None else None

        risk = risk_level.upper()

        if risk in ["HIGH", "CRITICAL"]:
            sim_str = f" Speaker verification also indicates low acoustic similarity ({sim_pct}%)." if sim_pct is not None else ""
            return (
                f"Based on the model results, the detector produced a high synthetic probability ({synth_pct}%)."
                f"{sim_str} Model confidence is rated at {conf_pct}%. Additional identity verification via secondary channel is recommended."
            )
        elif risk == "MEDIUM":
            sim_str = f" Speaker verification similarity is at {sim_pct}%." if sim_pct is not None else ""
            return (
                f"Based on the model results, moderate acoustic anomalies were detected ({synth_pct}% synthetic probability)."
                f"{sim_str} Exercise caution and verify caller identity if sensitive actions or transfers are requested."
            )
        else:
            return (
                f"Based on the model results, the voice audio exhibits natural vocal tract formants and pitch continuity."
                f" Synthetic probability is low ({synth_pct}%) with high confidence ({conf_pct}%). Primary authentication is satisfied."
            )

    async def _query_llm_provider(
        self,
        synthetic_probability: float,
        speaker_similarity: Optional[float],
        confidence: float,
        risk_level: str,
        audio_quality: str,
        reasons: List[str]
    ) -> str:
        """Execute HTTP API request to external LLM provider with 3.0s timeout."""
        prompt_content = (
            "You are VoxShield AI's voice security analyst. Explain the following detection metrics succinctly in 2-3 sentences. "
            "IMPORTANT: Start your response with 'Based on the model results...'. Do NOT invent unverified attack source identities, "
            "non-existent evidence, or unsupported claims.\n\n"
            f"Metrics: Synthetic Probability={round(synthetic_probability*100, 1)}%, "
            f"Speaker Similarity={round(speaker_similarity*100, 1) if speaker_similarity else 'N/A'}%, "
            f"Confidence={round(confidence*100, 1)}%, Risk Level={risk_level}, Quality={audio_quality}.\n"
            f"Reasons: {', '.join(reasons)}"
        )

        async with httpx.AsyncClient(timeout=3.0) as client:
            if self.llm_provider == "openai":
                response = await client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers={"Authorization": f"Bearer {self.llm_api_key}"},
                    json={
                        "model": "gpt-3.5-turbo",
                        "messages": [{"role": "user", "content": prompt_content}],
                        "max_tokens": 150
                    }
                )
                if response.status_code == 200:
                    data = response.json()
                    return data["choices"][0]["message"]["content"].strip()
            elif self.llm_provider == "gemini":
                url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key={self.llm_api_key}"
                response = await client.post(
                    url,
                    json={"contents": [{"parts": [{"text": prompt_content}]}]}
                )
                if response.status_code == 200:
                    data = response.json()
                    return data["candidates"][0]["content"]["parts"][0]["text"].strip()

        raise RuntimeError(f"LLM Provider {self.llm_provider} query failed or unsupported.")

explanation_service = ExplanationService()
