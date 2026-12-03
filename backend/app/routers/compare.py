from typing import Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile

from app.config import Settings, get_settings
from app.models.schemas import ContractComparisonResponse
from app.services.ai_analyzer import AIServiceUnavailableError, analyze_contract_with_ai
from app.services.comparator import compare_contracts_with_ai
from app.services.document_processor import DocumentValidationError, process_uploaded_document
from app.services.nlp_rules import extract_rule_signals
from app.services.session_store import session_store

router = APIRouter(prefix="/api/compare", tags=["compare"])


@router.post("", response_model=ContractComparisonResponse)
async def compare_contracts(
    contract_a_id: Optional[str] = Form(default=None),
    contract_b_id: Optional[str] = Form(default=None),
    file_a: Optional[UploadFile] = File(default=None),
    file_b: Optional[UploadFile] = File(default=None),
    settings: Settings = Depends(get_settings),
):
    """Compare two contracts (either previously analyzed in session or newly uploaded)."""
    async def resolve_contract(cid: Optional[str], upload: Optional[UploadFile], label: str):
        if cid:
            existing = session_store.get_contract(cid)
            if not existing:
                raise HTTPException(status_code=404, detail=f"{label} ID '{cid}' not found in session.")
            return existing
        if upload is not None:
            try:
                raw = await upload.read()
                meta, pages, full_text = process_uploaded_document(
                    filename=upload.filename or f"{label}.pdf",
                    file_bytes=raw,
                    settings=settings,
                )
            except DocumentValidationError as exc:
                raise HTTPException(status_code=400, detail=f"{label}: {exc}") from exc
            signals = extract_rule_signals(pages, full_text)
            analysis = analyze_contract_with_ai(meta, pages, full_text, signals, settings)
            session_store.save_contract(analysis)
            return analysis
        raise HTTPException(status_code=400, detail=f"Provide either {label} ID or upload a file.")

    try:
        contract_a = await resolve_contract(contract_a_id, file_a, "Contract A")
        contract_b = await resolve_contract(contract_b_id, file_b, "Contract B")
        comparison = compare_contracts_with_ai(contract_a, contract_b, settings)
    except AIServiceUnavailableError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    session_store.save_comparison(comparison)
    return comparison


@router.get("", response_model=list[ContractComparisonResponse])
def list_comparisons():
    return session_store.list_comparisons()
