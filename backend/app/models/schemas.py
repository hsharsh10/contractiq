from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, Field


RiskSeverity = Literal["Critical", "High", "Medium", "Low"]
EvidenceConfidence = Literal["High", "Medium", "Low"]
ChecklistStatus = Literal["Present", "Missing", "Incomplete", "Ambiguous"]


class DocumentPage(BaseModel):
    page_number: int
    text: str
    ocr_used: bool = False
    char_start: int = 0
    char_end: int = 0


class DocumentMetadata(BaseModel):
    filename: str
    file_type: Literal["pdf", "docx", "txt"]
    file_size_bytes: int
    page_count: int
    word_count: int
    char_count: int
    ocr_applied: bool = False
    ocr_pages: list[int] = Field(default_factory=list)
    processing_status: Literal["completed", "partial_ocr", "failed"] = "completed"
    uploaded_at: datetime = Field(default_factory=datetime.utcnow)


class ExtractedField(BaseModel):
    value: Optional[str] = None
    section_reference: Optional[str] = None
    page_number: Optional[int] = None
    confidence: EvidenceConfidence = "Medium"


class KeyContractInformation(BaseModel):
    contract_type: str
    contract_category: str
    parties_involved: list[str] = Field(default_factory=list)
    effective_date: ExtractedField = Field(default_factory=ExtractedField)
    expiration_date: ExtractedField = Field(default_factory=ExtractedField)
    contract_duration: ExtractedField = Field(default_factory=ExtractedField)
    payment_terms: ExtractedField = Field(default_factory=ExtractedField)
    renewal_conditions: ExtractedField = Field(default_factory=ExtractedField)
    termination_conditions: ExtractedField = Field(default_factory=ExtractedField)
    confidentiality_obligations: ExtractedField = Field(default_factory=ExtractedField)
    liability_limitations: ExtractedField = Field(default_factory=ExtractedField)
    indemnification_clauses: ExtractedField = Field(default_factory=ExtractedField)
    governing_law_jurisdiction: ExtractedField = Field(default_factory=ExtractedField)
    dispute_resolution: ExtractedField = Field(default_factory=ExtractedField)
    intellectual_property_rights: ExtractedField = Field(default_factory=ExtractedField)


class ContractSummary(BaseModel):
    executive_summary: str
    key_obligations: list[str] = Field(default_factory=list)
    important_dates_deadlines: list[str] = Field(default_factory=list)
    financial_commitments: list[str] = Field(default_factory=list)
    party_responsibilities: dict[str, list[str]] = Field(default_factory=dict)
    termination_renewal_overview: str
    major_risks_concerns: list[str] = Field(default_factory=list)


class RiskFinding(BaseModel):
    id: str
    risk_title: str
    severity: RiskSeverity
    category: str
    original_clause: str
    page_number: Optional[int] = None
    section_heading: Optional[str] = None
    clause_number: Optional[str] = None
    ai_explanation: str
    business_impact: str
    recommended_action: str
    suggested_replacement_clause: str
    evidence_confidence: EvidenceConfidence = "Medium"
    evidence_verified: bool = False
    fact_vs_interpretation: str = ""
    is_missing_clause_finding: bool = False
    checked_scope: Optional[str] = None
    requires_manual_review: bool = False
    user_verified: Optional[bool] = None
    char_start: Optional[int] = None
    char_end: Optional[int] = None


class ClauseAnalysis(BaseModel):
    id: str
    clause_number: Optional[str] = None
    section_heading: Optional[str] = None
    page_number: Optional[int] = None
    category: str
    original_clause: str
    risk_level: RiskSeverity
    explanation: str
    suggested_revised_wording: str
    ai_revision_disclaimer: str = (
        "AI-generated suggestion for business review only; requires review by qualified legal counsel."
    )
    char_start: Optional[int] = None
    char_end: Optional[int] = None


class ComplianceChecklistItem(BaseModel):
    id: str
    requirement: str
    category: str
    status: ChecklistStatus
    checked_scope: str
    evidence_reference: Optional[str] = None
    notes: str


class OverallRiskAssessment(BaseModel):
    overall_score: int = Field(ge=0, le=100)
    risk_tier: RiskSeverity
    contributing_factors: list[str] = Field(default_factory=list)
    summary_rationale: str
    disclaimer: str = (
        "This risk score is an AI-assisted operational indicator and is NOT a legally validated measurement or formal legal/regulatory compliance certification."
    )


class RuleValidationSignals(BaseModel):
    detected_dates: list[str] = Field(default_factory=list)
    detected_amounts: list[str] = Field(default_factory=list)
    inconsistent_dates_warnings: list[str] = Field(default_factory=list)
    total_clauses_segmented: int = 0


class ContractAnalysisResponse(BaseModel):
    contract_id: str
    metadata: DocumentMetadata
    pages: list[DocumentPage]
    full_text: str
    key_information: KeyContractInformation
    summary: ContractSummary
    risk_findings: list[RiskFinding]
    clauses: list[ClauseAnalysis]
    compliance_checklist: list[ComplianceChecklistItem]
    overall_risk: OverallRiskAssessment
    rule_signals: RuleValidationSignals
    ai_provider_used: str
    ai_model_used: str
    analyzed_at: datetime = Field(default_factory=datetime.utcnow)


class ComparisonClauseDiff(BaseModel):
    id: str
    topic: str
    change_type: Literal["added", "removed", "modified", "unchanged"]
    severity_impact: RiskSeverity
    contract_a_excerpt: Optional[str] = None
    contract_b_excerpt: Optional[str] = None
    contract_a_ref: Optional[str] = None
    contract_b_ref: Optional[str] = None
    analysis: str
    recommendation: str


class ContractComparisonResponse(BaseModel):
    comparison_id: str
    contract_a_id: str
    contract_b_id: str
    contract_a_name: str
    contract_b_name: str
    executive_diff_summary: str
    payment_terms_diff: str
    liability_diff: str
    termination_diff: str
    obligations_diff: str
    overall_risk_delta: str
    contract_a_risk_score: int
    contract_b_risk_score: int
    clause_diffs: list[ComparisonClauseDiff]
    compared_at: datetime = Field(default_factory=datetime.utcnow)
