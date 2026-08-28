import json
from typing import List, Optional
from fastapi import APIRouter, HTTPException, Depends, Query
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.models.detection import DetectionRecord
from app.models.incident import IncidentRecord
from app.schemas.history import DetectionRecordSchema, IncidentRecordSchema, IncidentStatusUpdate, CreateIncidentRequest

router = APIRouter(tags=["history"])

@router.get("/analyses", response_model=List[DetectionRecordSchema])
def list_analyses(
    q: Optional[str] = Query(None, description="Search query string"),
    risk_level: Optional[str] = Query(None, description="Filter by LOW | MEDIUM | HIGH | CRITICAL"),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db)
):
    """
    Search and filter persistent detection analysis history.
    """
    query = db.query(DetectionRecord)

    if risk_level and risk_level.upper() != "ALL":
        query = query.filter(DetectionRecord.risk_level == risk_level.upper())

    if q and q.strip():
        search_term = f"%{q.strip()}%"
        query = query.filter(DetectionRecord.original_filename.ilike(search_term))

    query = query.order_by(DetectionRecord.timestamp.desc())
    offset = (page - 1) * limit
    records = query.offset(offset).limit(limit).all()

    results = []
    for r in records:
        reasons_list = json.loads(r.reasons_json) if r.reasons_json else []
        results.append(DetectionRecordSchema(
            id=r.id,
            timestamp=r.timestamp.isoformat(),
            original_filename=r.original_filename,
            stored_filename=r.stored_filename,
            format=r.format,
            duration_seconds=r.duration_seconds,
            sample_rate=r.sample_rate,
            synthetic_probability=r.synthetic_probability,
            authenticity_score=r.authenticity_score,
            confidence_score=r.confidence_score,
            speaker_similarity=r.speaker_similarity,
            risk_score=r.risk_score,
            risk_level=r.risk_level,
            status=r.status,
            reasons=reasons_list,
            audio_url=r.audio_url,
            is_demo_mode=r.is_demo_mode
        ))
    return results

@router.get("/analyses/{id}", response_model=DetectionRecordSchema)
def get_analysis_detail(id: str, db: Session = Depends(get_db)):
    """Retrieve detailed single detection record."""
    r = db.query(DetectionRecord).filter(DetectionRecord.id == id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Analysis record not found.")

    reasons_list = json.loads(r.reasons_json) if r.reasons_json else []
    return DetectionRecordSchema(
        id=r.id,
        timestamp=r.timestamp.isoformat(),
        original_filename=r.original_filename,
        stored_filename=r.stored_filename,
        format=r.format,
        duration_seconds=r.duration_seconds,
        sample_rate=r.sample_rate,
        synthetic_probability=r.synthetic_probability,
        authenticity_score=r.authenticity_score,
        confidence_score=r.confidence_score,
        speaker_similarity=r.speaker_similarity,
        risk_score=r.risk_score,
        risk_level=r.risk_level,
        status=r.status,
        reasons=reasons_list,
        audio_url=r.audio_url,
        is_demo_mode=r.is_demo_mode
    )

@router.get("/incidents", response_model=List[IncidentRecordSchema])
def list_incidents(
    status: Optional[str] = Query(None),
    risk_level: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    """List logged security incident records."""
    query = db.query(IncidentRecord)
    if status and status.upper() != "ALL":
        query = query.filter(IncidentRecord.status == status.upper())
    if risk_level and risk_level.upper() != "ALL":
        query = query.filter(IncidentRecord.risk_level == risk_level.upper())

    records = query.order_by(IncidentRecord.timestamp.desc()).all()
    results = []
    for r in records:
        reasons_list = json.loads(r.reasons_json) if r.reasons_json else []
        results.append(IncidentRecordSchema(
            id=r.id,
            timestamp=r.timestamp.isoformat(),
            detection_id=r.detection_id,
            risk_level=r.risk_level,
            synthetic_probability=r.synthetic_probability,
            speaker_similarity=r.speaker_similarity,
            confidence=r.confidence,
            source=r.source,
            audio_reference=r.audio_reference,
            status=r.status,
            reasons=reasons_list,
            recommended_action=r.recommended_action
        ))
    return results

@router.patch("/incidents/{id}", response_model=IncidentRecordSchema)
def update_incident_status(id: str, payload: IncidentStatusUpdate, db: Session = Depends(get_db)):
    """Update security incident status (OPEN, UNDER_REVIEW, VERIFIED, DISMISSED, BLOCKED)."""
    r = db.query(IncidentRecord).filter(IncidentRecord.id == id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Incident record not found.")

    valid_statuses = ["OPEN", "UNDER_REVIEW", "VERIFIED", "DISMISSED", "BLOCKED"]
    new_status = payload.status.upper()
    if new_status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of: {valid_statuses}")

    r.status = new_status
    db.commit()
    db.refresh(r)

    reasons_list = json.loads(r.reasons_json) if r.reasons_json else []
    return IncidentRecordSchema(
        id=r.id,
        timestamp=r.timestamp.isoformat(),
        detection_id=r.detection_id,
        risk_level=r.risk_level,
        synthetic_probability=r.synthetic_probability,
        speaker_similarity=r.speaker_similarity,
        confidence=r.confidence,
        source=r.source,
        audio_reference=r.audio_reference,
        status=r.status,
        reasons=reasons_list,
        recommended_action=r.recommended_action
    )

@router.post("/incidents", response_model=IncidentRecordSchema, status_code=201)
def create_incident(payload: CreateIncidentRequest, db: Session = Depends(get_db)):
    """Authoritatively log a new security incident record into persistent database storage."""
    reasons_json_str = json.dumps(payload.reasons)
    inc = IncidentRecord(
        detection_id=payload.detection_id,
        risk_level=payload.risk_level.upper(),
        synthetic_probability=payload.synthetic_probability,
        speaker_similarity=payload.speaker_similarity,
        confidence=payload.confidence,
        source=payload.source.upper(),
        audio_reference=payload.audio_reference,
        status="OPEN",
        reasons_json=reasons_json_str,
        recommended_action=payload.recommended_action
    )
    db.add(inc)
    db.commit()
    db.refresh(inc)

    return IncidentRecordSchema(
        id=inc.id,
        timestamp=inc.timestamp.isoformat(),
        detection_id=inc.detection_id,
        risk_level=inc.risk_level,
        synthetic_probability=inc.synthetic_probability,
        speaker_similarity=inc.speaker_similarity,
        confidence=inc.confidence,
        source=inc.source,
        audio_reference=inc.audio_reference,
        status=inc.status,
        reasons=payload.reasons,
        recommended_action=inc.recommended_action
    )

@router.get("/incidents/{id}", response_model=IncidentRecordSchema)
def get_incident_detail(id: str, db: Session = Depends(get_db)):
    """Retrieve single incident record detail by ID."""
    r = db.query(IncidentRecord).filter(IncidentRecord.id == id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Incident record not found.")

    reasons_list = json.loads(r.reasons_json) if r.reasons_json else []
    return IncidentRecordSchema(
        id=r.id,
        timestamp=r.timestamp.isoformat(),
        detection_id=r.detection_id,
        risk_level=r.risk_level,
        synthetic_probability=r.synthetic_probability,
        speaker_similarity=r.speaker_similarity,
        confidence=r.confidence,
        source=r.source,
        audio_reference=r.audio_reference,
        status=r.status,
        reasons=reasons_list,
        recommended_action=r.recommended_action
    )

@router.delete("/incidents/{id}")
def delete_incident(id: str, db: Session = Depends(get_db)):
    """Delete an incident record from database."""
    r = db.query(IncidentRecord).filter(IncidentRecord.id == id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Incident record not found.")

    db.delete(r)
    db.commit()
    return {"success": True, "message": f"Incident {id} deleted successfully."}
