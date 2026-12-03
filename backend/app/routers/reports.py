from fastapi import APIRouter, HTTPException
from fastapi.responses import Response

from app.services.report_generator import (
    generate_analysis_pdf,
    generate_comparison_pdf,
    generate_findings_csv,
)
from app.services.session_store import session_store

router = APIRouter(prefix="/api/reports", tags=["reports"])


@router.get("/contracts/{contract_id}/pdf")
def download_contract_pdf(contract_id: str):
    contract = session_store.get_contract(contract_id)
    if not contract:
        raise HTTPException(status_code=404, detail="Contract not found in current session.")
    pdf_bytes = generate_analysis_pdf(contract)
    safe_name = contract.metadata.filename.rsplit(".", 1)[0].replace(" ", "_")
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{safe_name}_ContractIQ_Report.pdf"'},
    )


@router.get("/contracts/{contract_id}/csv")
def download_contract_csv(contract_id: str):
    contract = session_store.get_contract(contract_id)
    if not contract:
        raise HTTPException(status_code=404, detail="Contract not found in current session.")
    csv_text = generate_findings_csv(contract)
    safe_name = contract.metadata.filename.rsplit(".", 1)[0].replace(" ", "_")
    return Response(
        content=csv_text,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{safe_name}_Risk_Findings.csv"'},
    )


@router.get("/comparisons/{comparison_id}/pdf")
def download_comparison_pdf(comparison_id: str):
    comparison = session_store.get_comparison(comparison_id)
    if not comparison:
        raise HTTPException(status_code=404, detail="Comparison not found in current session.")
    pdf_bytes = generate_comparison_pdf(comparison)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="ContractIQ_Comparison_Report.pdf"'},
    )
