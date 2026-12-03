import json
from typing import Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from pydantic import BaseModel

from app.config import Settings, get_settings
from app.models.schemas import ContractAnalysisResponse
from app.services.ai_analyzer import AIServiceUnavailableError, analyze_contract_with_ai
from app.services.document_processor import DocumentValidationError, process_uploaded_document
from app.services.embeddings import rank_texts_semantically
from app.services.nlp_rules import extract_rule_signals
from app.services.session_store import session_store

router = APIRouter(prefix="/api/contracts", tags=["contracts"])


class VerifyFindingRequest(BaseModel):
    verified: bool


class ClauseSearchRequest(BaseModel):
    query: str
    contract_id: Optional[str] = None
    category: Optional[str] = None
    risk_level: Optional[str] = None


@router.post("/analyze", response_model=ContractAnalysisResponse)
async def analyze_contract(
    file: UploadFile = File(...),
    checklist_json: Optional[str] = Form(default=None),
    settings: Settings = Depends(get_settings),
):
    """Upload a PDF, DOCX, or TXT contract and run full AI + rule-grounded analysis."""
    custom_checklist: Optional[list[str]] = None
    if checklist_json:
        try:
            parsed = json.loads(checklist_json)
            if isinstance(parsed, list):
                custom_checklist = [str(item).strip() for item in parsed if str(item).strip()]
        except json.JSONDecodeError as exc:
            raise HTTPException(status_code=400, detail=f"Invalid checklist_json: {exc}") from exc

    try:
        file_bytes = await file.read()
        metadata, pages, full_text = process_uploaded_document(
            filename=file.filename or "document",
            file_bytes=file_bytes,
            settings=settings,
        )
    except DocumentValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    rule_signals = extract_rule_signals(pages, full_text)

    try:
        analysis = analyze_contract_with_ai(
            metadata=metadata,
            pages=pages,
            full_text=full_text,
            rule_signals=rule_signals,
            settings=settings,
            custom_checklist=custom_checklist,
        )
    except AIServiceUnavailableError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    session_store.save_contract(analysis)
    return analysis


@router.get("", response_model=list[ContractAnalysisResponse])
def list_session_contracts():
    """List all contracts analyzed during the current active session."""
    return session_store.list_contracts()


@router.get("/{contract_id}", response_model=ContractAnalysisResponse)
def get_contract_analysis(contract_id: str):
    contract = session_store.get_contract(contract_id)
    if not contract:
        raise HTTPException(status_code=404, detail="Contract not found in current session.")
    return contract


@router.patch("/{contract_id}/findings/{finding_id}/verify", response_model=ContractAnalysisResponse)
def verify_finding(contract_id: str, finding_id: str, body: VerifyFindingRequest):
    updated = session_store.update_finding_verification(contract_id, finding_id, body.verified)
    if not updated:
        raise HTTPException(status_code=404, detail="Contract or finding not found.")
    return updated


@router.post("/clauses/search")
def search_clauses(
    req: ClauseSearchRequest,
    settings: Settings = Depends(get_settings),
):
    """Semantic + filtered search across clauses in the current session."""
    contracts = session_store.list_contracts()
    if req.contract_id:
        contracts = [c for c in contracts if c.contract_id == req.contract_id]

    candidates = []
    for c in contracts:
        for cl in c.clauses:
            if req.category and cl.category.lower() != req.category.lower():
                continue
            if req.risk_level and cl.risk_level.lower() != req.risk_level.lower():
                continue
            candidates.append(
                {
                    "contract_id": c.contract_id,
                    "filename": c.metadata.filename,
                    "clause": cl,
                }
            )

    if not req.query.strip():
        return candidates

    texts = [f"{item['clause'].category} {item['clause'].section_heading or ''} {item['clause'].original_clause}" for item in candidates]
    ranked = rank_texts_semantically(req.query, texts, settings)
    return [
        {**candidates[idx], "similarity_score": round(score, 4)}
        for idx, score in ranked
    ]
