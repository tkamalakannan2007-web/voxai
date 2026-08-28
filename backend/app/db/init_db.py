import os
import sys
import json
from datetime import datetime, timedelta

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))

from app.db.session import engine, Base, SessionLocal
from app.models.detection import DetectionRecord
from app.models.incident import IncidentRecord

def init_db():
    # Create all tables
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    try:
        # Seed initial records if empty
        if db.query(DetectionRecord).count() == 0:
            now = datetime.utcnow()
            
            rec1 = DetectionRecord(
                id="det-001",
                timestamp=now - timedelta(minutes=2),
                original_filename="incoming_call_clone_sample.wav",
                stored_filename="sample_speech_16k_mono.wav",
                format="WAV",
                duration_seconds=4.5,
                sample_rate=16000,
                synthetic_probability=0.884,
                authenticity_score=0.116,
                confidence_score=0.945,
                speaker_similarity=0.245,
                risk_score=88.5,
                risk_level="CRITICAL",
                status="FLAGGED",
                reasons_json=json.dumps(["High synthetic probability (88.4%)", "Speaker mismatch (similarity 24.5% vs 72.0% required)"]),
                audio_url="/api/v1/audio/sample_speech_16k_mono.wav",
                is_demo_mode=True
            )
            
            rec2 = DetectionRecord(
                id="det-002",
                timestamp=now - timedelta(minutes=15),
                original_filename="authentic_user_verification.wav",
                stored_filename="sample_speech_16k_mono.wav",
                format="WAV",
                duration_seconds=5.0,
                sample_rate=16000,
                synthetic_probability=0.082,
                authenticity_score=0.918,
                confidence_score=0.960,
                speaker_similarity=0.912,
                risk_score=12.0,
                risk_level="LOW",
                status="COMPLETED",
                reasons_json=json.dumps(["Synthetic Voice Probability: 8.2%", "Speaker Identity Match confirmed"]),
                audio_url="/api/v1/audio/sample_speech_16k_mono.wav",
                is_demo_mode=True
            )

            rec3 = DetectionRecord(
                id="det-003",
                timestamp=now - timedelta(minutes=45),
                original_filename="telephony_voice_clip.wav",
                stored_filename="sample_music_44k_stereo.wav",
                format="WAV",
                duration_seconds=3.2,
                sample_rate=16000,
                synthetic_probability=0.520,
                authenticity_score=0.480,
                confidence_score=0.680,
                speaker_similarity=None,
                risk_score=52.0,
                risk_level="MEDIUM",
                status="REVIEWED",
                reasons_json=json.dumps(["Synthetic Voice Probability: 52.0%", "Uncertain confidence margin"]),
                audio_url="/api/v1/audio/sample_music_44k_stereo.wav",
                is_demo_mode=True
            )
            
            db.add_all([rec1, rec2, rec3])

            # Seed Critical Incident
            inc1 = IncidentRecord(
                id="inc-001",
                timestamp=now - timedelta(minutes=2),
                detection_id="det-001",
                risk_level="CRITICAL",
                synthetic_probability=0.884,
                speaker_similarity=0.245,
                confidence=0.945,
                source="MOCK_CALL",
                audio_reference="incoming_call_clone_sample.wav",
                status="OPEN",
                reasons_json=json.dumps(["High synthetic probability (88.4%)", "Speaker mismatch penalty applied"]),
                recommended_action="BLOCK - Confirmed Voice Clone Attack; terminate session and log incident"
            )
            db.add(inc1)
            
            db.commit()
            print("Database initialized & seeded with initial demo records.")
    finally:
        db.close()

if __name__ == "__main__":
    init_db()
