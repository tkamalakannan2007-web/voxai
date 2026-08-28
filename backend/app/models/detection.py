import uuid
from datetime import datetime
from sqlalchemy import Column, String, Float, Integer, Text, DateTime, Boolean
from app.db.session import Base

class DetectionRecord(Base):
    __tablename__ = "detection_records"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
    original_filename = Column(String, nullable=False, index=True)
    stored_filename = Column(String, nullable=False)
    format = Column(String, nullable=False)
    duration_seconds = Column(Float, nullable=False)
    sample_rate = Column(Integer, nullable=False)
    
    synthetic_probability = Column(Float, nullable=True)
    authenticity_score = Column(Float, nullable=True)
    confidence_score = Column(Float, nullable=True)
    speaker_similarity = Column(Float, nullable=True)
    
    risk_score = Column(Float, nullable=False, default=0.0, index=True)
    risk_level = Column(String, nullable=False, default="LOW", index=True) # LOW, MEDIUM, HIGH, CRITICAL
    status = Column(String, nullable=False, default="COMPLETED") # COMPLETED, FLAGGED, REVIEWED
    
    reasons_json = Column(Text, nullable=True)
    audio_url = Column(String, nullable=False)
    is_demo_mode = Column(Boolean, default=False)
