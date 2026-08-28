import uuid
from datetime import datetime
from sqlalchemy import Column, String, Float, Text, DateTime
from app.db.session import Base

class IncidentRecord(Base):
    __tablename__ = "incident_records"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
    detection_id = Column(String, nullable=True, index=True)
    risk_level = Column(String, nullable=False, index=True) # HIGH, CRITICAL
    
    synthetic_probability = Column(Float, nullable=False)
    speaker_similarity = Column(Float, nullable=True)
    confidence = Column(Float, nullable=False)
    
    source = Column(String, nullable=False, default="WEB_ANALYSIS") # WEB_ANALYSIS, LIVE_STREAM, MOCK_CALL
    audio_reference = Column(String, nullable=False)
    status = Column(String, nullable=False, default="OPEN", index=True) # OPEN, UNDER_REVIEW, VERIFIED, DISMISSED, BLOCKED
    
    reasons_json = Column(Text, nullable=True)
    recommended_action = Column(String, nullable=False)
