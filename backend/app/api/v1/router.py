from fastapi import APIRouter
from app.api.v1.endpoints import audio, analysis, speaker, risk, history, dashboard, eval

api_router = APIRouter()
api_router.include_router(audio.router)
api_router.include_router(analysis.router)
api_router.include_router(speaker.router)
api_router.include_router(risk.router)
api_router.include_router(history.router)
api_router.include_router(dashboard.router)
api_router.include_router(eval.router)
