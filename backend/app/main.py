from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import Settings, get_settings
from app.routers import compare, contracts, dashboard, reports
from app.services.ai_analyzer import DEFAULT_CHECKLIST

app = FastAPI(
    title="Contract IQ API",
    description="AI-Powered Contract Intelligence Platform — Understand Contracts. Identify Risks. Make Smarter Decisions.",
    version="1.0.0",
)

settings = get_settings()
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(contracts.router)
app.include_router(compare.router)
app.include_router(reports.router)
app.include_router(dashboard.router)


@app.get("/")
def root():
    return {
        "service": "Contract IQ API",
        "status": "running",
        "health": "/api/health",
        "docs": "/docs",
    }


@app.get("/api/health")
def health_check(cfg: Settings = Depends(get_settings)):
    return {
        "status": "ok",
        "ai_provider": cfg.ai_provider,
        "ai_model": cfg.active_model_name(),
        "ai_configured": cfg.is_ai_configured,
        "max_file_size_mb": cfg.max_file_size_mb,
        "default_checklist": DEFAULT_CHECKLIST,
        "disclosure": (
            f"Uploaded documents are processed temporarily in active session memory and sent to "
            f"the configured AI provider ({cfg.ai_provider}: {cfg.active_model_name()}) for analysis."
        ),
    }
