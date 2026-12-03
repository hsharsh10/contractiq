import csv
import io
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import (
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

from app.models.schemas import ContractAnalysisResponse, ContractComparisonResponse

NAVY = colors.HexColor("#0F172A")
SLATE = colors.HexColor("#334155")
LIGHT_BG = colors.HexColor("#F8FAFC")
BLUE_ACCENT = colors.HexColor("#2563EB")
BORDER_GRAY = colors.HexColor("#CBD5E1")

SEVERITY_COLORS = {
    "Critical": colors.HexColor("#DC2626"),
    "High": colors.HexColor("#EA580C"),
    "Medium": colors.HexColor("#D97706"),
    "Low": colors.HexColor("#2563EB"),
}


def generate_analysis_pdf(analysis: ContractAnalysisResponse) -> bytes:
    """Generate an enterprise-grade PDF intelligence report for a contract analysis."""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=LETTER,
        leftMargin=0.65 * inch,
        rightMargin=0.65 * inch,
        topMargin=0.65 * inch,
        bottomMargin=0.65 * inch,
        title=f"Contract IQ Report - {analysis.metadata.filename}",
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "CIQTitle",
        parent=styles["Title"],
        fontSize=20,
        textColor=NAVY,
        spaceAfter=4,
    )
    subtitle_style = ParagraphStyle(
        "CIQSubtitle",
        parent=styles["Normal"],
        fontSize=10,
        textColor=SLATE,
        spaceAfter=14,
    )
    h2_style = ParagraphStyle(
        "CIQH2",
        parent=styles["Heading2"],
        fontSize=13,
        textColor=NAVY,
        spaceBefore=14,
        spaceAfter=6,
    )
    body_style = ParagraphStyle(
        "CIQBody",
        parent=styles["Normal"],
        fontSize=9.5,
        leading=13.5,
        textColor=colors.HexColor("#1E293B"),
        spaceAfter=6,
    )
    quote_style = ParagraphStyle(
        "CIQQuote",
        parent=styles["Normal"],
        fontSize=8.5,
        leading=12,
        textColor=SLATE,
        leftIndent=10,
        rightIndent=10,
        spaceAfter=6,
    )

    story = []

    # Header
    story.append(Paragraph("CONTRACT IQ — ENTERPRISE CONTRACT INTELLIGENCE REPORT", title_style))
    story.append(
        Paragraph(
            f"Document: <b>{escape(analysis.metadata.filename)}</b> | "
            f"Pages: {analysis.metadata.page_count} | "
            f"Type: {escape(analysis.key_information.contract_type)} | "
            f"Model: {escape(analysis.ai_model_used)}",
            subtitle_style,
        )
    )

    # Overall Risk Assessment Banner Table
    risk_color = SEVERITY_COLORS.get(analysis.overall_risk.risk_tier, NAVY)
    overview_data = [
        ["Overall Risk Score", "Risk Tier", "Total Findings", "Contract Category"],
        [
            f"{analysis.overall_risk.overall_score} / 100",
            analysis.overall_risk.risk_tier,
            str(len(analysis.risk_findings)),
            analysis.key_information.contract_category,
        ],
    ]
    overview_table = Table(overview_data, colWidths=[1.5 * inch, 1.3 * inch, 1.3 * inch, 3.0 * inch])
    overview_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), NAVY),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 9),
                ("BACKGROUND", (0, 1), (-1, 1), LIGHT_BG),
                ("TEXTCOLOR", (1, 1), (1, 1), risk_color),
                ("FONTNAME", (0, 1), (-1, 1), "Helvetica-Bold"),
                ("GRID", (0, 0), (-1, -1), 0.5, BORDER_GRAY),
                ("PADDING", (0, 0), (-1, -1), 7),
            ]
        )
    )
    story.append(overview_table)
    story.append(Spacer(1, 8))
    story.append(Paragraph(f"<i>{escape(analysis.overall_risk.disclaimer)}</i>", quote_style))

    # Executive Summary
    story.append(Paragraph("1. Executive Summary", h2_style))
    story.append(Paragraph(escape(analysis.summary.executive_summary), body_style))

    if analysis.summary.key_obligations:
        story.append(Paragraph("<b>Key Contractual Obligations:</b>", body_style))
        for item in analysis.summary.key_obligations[:8]:
            story.append(Paragraph(f"• {escape(item)}", body_style))

    # Key Contract Information
    story.append(Paragraph("2. Extracted Key Information", h2_style))
    ki = analysis.key_information
    ki_rows = [
        ["Field", "Extracted Value", "Reference"],
        ["Parties Involved", ", ".join(ki.parties_involved) or "Not specified", "Header / Preamble"],
        ["Effective Date", ki.effective_date.value or "Not specified", f"p.{ki.effective_date.page_number or '?'} {ki.effective_date.section_reference or ''}"],
        ["Expiration Date", ki.expiration_date.value or "Not specified", f"p.{ki.expiration_date.page_number or '?'} {ki.expiration_date.section_reference or ''}"],
        ["Payment Terms", ki.payment_terms.value or "Not specified", f"p.{ki.payment_terms.page_number or '?'} {ki.payment_terms.section_reference or ''}"],
        ["Liability Cap", ki.liability_limitations.value or "Not specified", f"p.{ki.liability_limitations.page_number or '?'} {ki.liability_limitations.section_reference or ''}"],
        ["Termination", ki.termination_conditions.value or "Not specified", f"p.{ki.termination_conditions.page_number or '?'} {ki.termination_conditions.section_reference or ''}"],
        ["Governing Law", ki.governing_law_jurisdiction.value or "Not specified", f"p.{ki.governing_law_jurisdiction.page_number or '?'} {ki.governing_law_jurisdiction.section_reference or ''}"],
    ]
    ki_table = Table(ki_rows, colWidths=[1.5 * inch, 3.8 * inch, 1.8 * inch])
    ki_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), NAVY),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, LIGHT_BG]),
                ("GRID", (0, 0), (-1, -1), 0.5, BORDER_GRAY),
                ("PADDING", (0, 0), (-1, -1), 6),
            ]
        )
    )
    story.append(ki_table)

    # Evidence-Backed Risk Findings
    story.append(Paragraph("3. Evidence-Backed Risk Findings", h2_style))
    for idx, finding in enumerate(analysis.risk_findings, start=1):
        ref = f"Page {finding.page_number or 'N/A'}"
        if finding.section_heading:
            ref += f" | {finding.section_heading}"
        story.append(
            Paragraph(
                f"<b>{idx}. [{escape(finding.severity)}] {escape(finding.risk_title)}</b> "
                f"({escape(ref)} | Confidence: {escape(finding.evidence_confidence)})",
                body_style,
            )
        )
        story.append(Paragraph(f"<b>Evidence Excerpt:</b> \"{escape(finding.original_clause[:600])}\"", quote_style))
        story.append(Paragraph(f"<b>AI Explanation:</b> {escape(finding.ai_explanation)}", body_style))
        story.append(Paragraph(f"<b>Business Impact:</b> {escape(finding.business_impact)}", body_style))
        story.append(Paragraph(f"<b>Recommended Action:</b> {escape(finding.recommended_action)}", body_style))
        story.append(
            Paragraph(
                f"<b>Suggested Replacement (AI Draft — Legal Review Required):</b> {escape(finding.suggested_replacement_clause[:600])}",
                quote_style,
            )
        )
        story.append(Spacer(1, 6))

    # Compliance Checklist
    story.append(Paragraph("4. Business Review Checklist", h2_style))
    story.append(
        Paragraph(
            "<i>Note: Checklist results support internal business review and do not constitute formal legal or regulatory compliance certification.</i>",
            quote_style,
        )
    )
    chk_rows = [["Requirement", "Status", "Scope / Reference"]]
    for item in analysis.compliance_checklist:
        chk_rows.append([item.requirement, item.status, item.evidence_reference or item.checked_scope])
    chk_table = Table(chk_rows, colWidths=[2.7 * inch, 1.1 * inch, 3.3 * inch])
    chk_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), NAVY),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, LIGHT_BG]),
                ("GRID", (0, 0), (-1, -1), 0.5, BORDER_GRAY),
                ("PADDING", (0, 0), (-1, -1), 5),
            ]
        )
    )
    story.append(chk_table)

    doc.build(story)
    return buffer.getvalue()


def generate_findings_csv(analysis: ContractAnalysisResponse) -> str:
    """Export structured risk findings to CSV string."""
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(
        [
            "Finding ID",
            "Risk Title",
            "Severity",
            "Category",
            "Page Number",
            "Section Heading",
            "Clause Number",
            "Evidence Confidence",
            "Evidence Verified",
            "Requires Manual Review",
            "Original Clause",
            "AI Explanation",
            "Business Impact",
            "Recommended Action",
            "Suggested Replacement Clause (Requires Legal Review)",
        ]
    )
    for f in analysis.risk_findings:
        writer.writerow(
            [
                f.id,
                f.risk_title,
                f.severity,
                f.category,
                f.page_number or "",
                f.section_heading or "",
                f.clause_number or "",
                f.evidence_confidence,
                f.evidence_verified,
                f.requires_manual_review,
                f.original_clause,
                f.ai_explanation,
                f.business_impact,
                f.recommended_action,
                f.suggested_replacement_clause,
            ]
        )
    return output.getvalue()


def generate_comparison_pdf(comparison: ContractComparisonResponse) -> bytes:
    """Generate a PDF report for a Contract Comparison."""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=LETTER,
        leftMargin=0.65 * inch,
        rightMargin=0.65 * inch,
        topMargin=0.65 * inch,
        bottomMargin=0.65 * inch,
        title="Contract IQ Comparison Report",
    )
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle("CmpTitle", parent=styles["Title"], fontSize=18, textColor=NAVY)
    h2_style = ParagraphStyle("CmpH2", parent=styles["Heading2"], fontSize=12, textColor=NAVY, spaceBefore=10)
    body_style = ParagraphStyle("CmpBody", parent=styles["Normal"], fontSize=9.5, leading=13)

    story = [
        Paragraph("CONTRACT IQ — CONTRACT COMPARISON REPORT", title_style),
        Paragraph(
            f"<b>Contract A:</b> {escape(comparison.contract_a_name)} (Risk Score: {comparison.contract_a_risk_score}/100)<br/>"
            f"<b>Contract B:</b> {escape(comparison.contract_b_name)} (Risk Score: {comparison.contract_b_risk_score}/100)",
            body_style,
        ),
        Spacer(1, 8),
        Paragraph("Executive Diff Summary", h2_style),
        Paragraph(escape(comparison.executive_diff_summary), body_style),
        Paragraph("Key Commercial & Legal Differences", h2_style),
        Paragraph(f"<b>Payment Terms:</b> {escape(comparison.payment_terms_diff)}", body_style),
        Paragraph(f"<b>Liability:</b> {escape(comparison.liability_diff)}", body_style),
        Paragraph(f"<b>Termination:</b> {escape(comparison.termination_diff)}", body_style),
        Paragraph(f"<b>Obligations:</b> {escape(comparison.obligations_diff)}", body_style),
        Paragraph(f"<b>Overall Risk Delta:</b> {escape(comparison.overall_risk_delta)}", body_style),
        Paragraph("Clause-Level Changes", h2_style),
    ]

    for idx, diff in enumerate(comparison.clause_diffs, start=1):
        story.append(
            Paragraph(
                f"<b>{idx}. [{escape(diff.change_type.upper())} | {escape(diff.severity_impact)}] {escape(diff.topic)}</b>",
                body_style,
            )
        )
        story.append(Paragraph(escape(diff.analysis), body_style))
        story.append(Paragraph(f"<i>Recommendation:</i> {escape(diff.recommendation)}", body_style))
        story.append(Spacer(1, 5))

    doc.build(story)
    return buffer.getvalue()
