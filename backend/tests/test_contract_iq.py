import io
import docx
import fitz
import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import app
from app.models.schemas import DocumentPage, RiskFinding
from app.services.document_processor import (
    DocumentValidationError,
    process_uploaded_document,
)
from app.services.nlp_rules import extract_rule_signals, verify_and_ground_finding
from app.services.report_generator import generate_analysis_pdf, generate_findings_csv


def _make_sample_pdf_bytes(text: str) -> bytes:
    doc = fitz.open()
    page = doc.new_page()
    page.insert_text((72, 72), text)
    pdf_bytes = doc.tobytes()
    doc.close()
    return pdf_bytes


def _make_sample_docx_bytes(text: str) -> bytes:
    d = docx.Document()
    for para in text.split("\n\n"):
        d.add_paragraph(para)
    buf = io.BytesIO()
    d.save(buf)
    return buf.getvalue()


def test_document_processor_txt_pdf_docx():
    settings = Settings(gemini_api_key="")
    sample_text = (
        "1. Payment Terms\nCustomer shall pay within 90 days of invoice receipt ($50,000 USD).\n\n"
        "2. Limitation of Liability\nVendor liability is unlimited for all claims arising on or after January 15, 2026."
    )

    # TXT
    meta_txt, pages_txt, full_txt = process_uploaded_document("msa.txt", sample_text.encode("utf-8"), settings)
    assert meta_txt.file_type == "txt"
    assert meta_txt.page_count == 1
    assert "90 days" in full_txt

    # PDF
    pdf_bytes = _make_sample_pdf_bytes(sample_text)
    meta_pdf, pages_pdf, full_pdf = process_uploaded_document("msa.pdf", pdf_bytes, settings)
    assert meta_pdf.file_type == "pdf"
    assert meta_pdf.page_count == 1
    assert "Payment Terms" in full_pdf

    # DOCX
    docx_bytes = _make_sample_docx_bytes(sample_text)
    meta_docx, pages_docx, full_docx = process_uploaded_document("msa.docx", docx_bytes, settings)
    assert meta_docx.file_type == "docx"
    assert "Limitation of Liability" in full_docx


def test_document_validation_rejects_bad_types_and_magic_bytes():
    settings = Settings(gemini_api_key="", max_file_size_mb=1)
    with pytest.raises(DocumentValidationError):
        process_uploaded_document("malware.exe", b"MZ...", settings)

    with pytest.raises(DocumentValidationError):
        process_uploaded_document("fake.pdf", b"NOT_A_PDF", settings)

    with pytest.raises(DocumentValidationError):
        process_uploaded_document("empty.txt", b"", settings)


def test_rule_signals_and_evidence_grounding():
    pages = [
        DocumentPage(
            page_number=1,
            text="1. Liability\nVendor shall have unlimited liability for all indirect damages.\nEffective Date: January 15, 2026. Fee: $120,000.",
            char_start=0,
            char_end=150,
        )
    ]
    full_text = "[Page 1]\n" + pages[0].text
    pages[0].char_end = len(full_text)

    signals = extract_rule_signals(pages, full_text)
    assert "January 15, 2026" in signals.detected_dates
    assert "$120,000" in signals.detected_amounts

    # Grounded finding
    real_finding = RiskFinding(
        id="r1",
        risk_title="Unlimited Liability",
        severity="Critical",
        category="Liability",
        original_clause="Vendor shall have unlimited liability for all indirect damages.",
        ai_explanation="No cap on damages.",
        business_impact="Uncapped financial exposure.",
        recommended_action="Cap at 12 months fees.",
        suggested_replacement_clause="Liability shall be capped at fees paid in prior 12 months.",
    )
    grounded = verify_and_ground_finding(real_finding, pages, full_text)
    assert grounded.evidence_verified is True
    assert grounded.evidence_confidence == "High"
    assert grounded.page_number == 1

    # Fabricated finding must be flagged for manual review
    fake_finding = RiskFinding(
        id="r2",
        risk_title="Hallucinated Penalty",
        severity="High",
        category="Penalties",
        original_clause="Party B must pay a 500% punitive surcharge on Tuesdays.",
        ai_explanation="Test",
        business_impact="Test",
        recommended_action="Test",
        suggested_replacement_clause="Test",
    )
    ungrounded = verify_and_ground_finding(fake_finding, pages, full_text)
    assert ungrounded.evidence_verified is False
    assert ungrounded.requires_manual_review is True
    assert ungrounded.evidence_confidence == "Low"


def test_api_health_and_graceful_503_without_ai_key(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "")
    from app.config import get_settings
    get_settings.cache_clear()

    client = TestClient(app)
    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json()["ai_configured"] is False

    # Uploading a valid contract without AI configured must return 503 (never fake analysis)
    resp = client.post(
        "/api/contracts/analyze",
        files={"file": ("sample.txt", b"This Agreement is effective January 1, 2026 between Alpha Corp and Beta LLC.", "text/plain")},
    )
    assert resp.status_code == 503
    assert "not configured" in resp.json()["detail"].lower()


def test_pdf_and_csv_report_generation(monkeypatch):
    # Verify PDF and CSV generators produce valid non-empty outputs
    from app.models.schemas import (
        ContractAnalysisResponse,
        ContractSummary,
        DocumentMetadata,
        KeyContractInformation,
        OverallRiskAssessment,
        RuleValidationSignals,
    )

    sample = ContractAnalysisResponse(
        contract_id="test-123",
        metadata=DocumentMetadata(
            filename="vendor_msa.pdf",
            file_type="pdf",
            file_size_bytes=2048,
            page_count=1,
            word_count=50,
            char_count=300,
        ),
        pages=[DocumentPage(page_number=1, text="Sample contract text", char_start=0, char_end=20)],
        full_text="[Page 1]\nSample contract text",
        key_information=KeyContractInformation(
            contract_type="Master Services Agreement",
            contract_category="Commercial / Vendor",
            parties_involved=["Acme Corp", "Globex Inc"],
        ),
        summary=ContractSummary(
            executive_summary="Standard vendor MSA with uncapped liability.",
            termination_renewal_overview="30-day notice.",
        ),
        risk_findings=[
            RiskFinding(
                id="f1",
                risk_title="Unlimited Liability",
                severity="Critical",
                category="Liability",
                original_clause="Sample contract text",
                page_number=1,
                ai_explanation="No cap.",
                business_impact="High exposure.",
                recommended_action="Add 12-month cap.",
                suggested_replacement_clause="Liability capped at 12 months fees.",
                evidence_confidence="High",
                evidence_verified=True,
            )
        ],
        clauses=[],
        compliance_checklist=[],
        overall_risk=OverallRiskAssessment(
            overall_score=78,
            risk_tier="High",
            contributing_factors=["Unlimited liability"],
            summary_rationale="Elevated exposure due to uncapped liability.",
        ),
        rule_signals=RuleValidationSignals(),
        ai_provider_used="gemini",
        ai_model_used="gemini-4-hydrogen",
    )

    pdf_bytes = generate_analysis_pdf(sample)
    assert pdf_bytes.startswith(b"%PDF")
    assert len(pdf_bytes) > 1000

    csv_text = generate_findings_csv(sample)
    assert "Unlimited Liability" in csv_text
    assert "Critical" in csv_text
