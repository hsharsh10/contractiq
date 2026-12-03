export type RiskSeverity = 'Critical' | 'High' | 'Medium' | 'Low';
export type EvidenceConfidence = 'High' | 'Medium' | 'Low';
export type ChecklistStatus = 'Present' | 'Missing' | 'Incomplete' | 'Ambiguous';

export interface DocumentPage {
  page_number: number;
  text: string;
  ocr_used: boolean;
  char_start: number;
  char_end: number;
}

export interface DocumentMetadata {
  filename: string;
  file_type: 'pdf' | 'docx' | 'txt';
  file_size_bytes: number;
  page_count: number;
  word_count: number;
  char_count: number;
  ocr_applied: boolean;
  ocr_pages: number[];
  processing_status: 'completed' | 'partial_ocr' | 'failed';
  uploaded_at: string;
}

export interface ExtractedField {
  value: string | null;
  section_reference: string | null;
  page_number: number | null;
  confidence: EvidenceConfidence;
}

export interface KeyContractInformation {
  contract_type: string;
  contract_category: string;
  parties_involved: string[];
  effective_date: ExtractedField;
  expiration_date: ExtractedField;
  contract_duration: ExtractedField;
  payment_terms: ExtractedField;
  renewal_conditions: ExtractedField;
  termination_conditions: ExtractedField;
  confidentiality_obligations: ExtractedField;
  liability_limitations: ExtractedField;
  indemnification_clauses: ExtractedField;
  governing_law_jurisdiction: ExtractedField;
  dispute_resolution: ExtractedField;
  intellectual_property_rights: ExtractedField;
}

export interface ContractSummary {
  executive_summary: string;
  key_obligations: string[];
  important_dates_deadlines: string[];
  financial_commitments: string[];
  party_responsibilities: Record<string, string[]>;
  termination_renewal_overview: string;
  major_risks_concerns: string[];
}

export interface RiskFinding {
  id: string;
  risk_title: string;
  severity: RiskSeverity;
  category: string;
  original_clause: string;
  page_number: number | null;
  section_heading: string | null;
  clause_number: string | null;
  ai_explanation: string;
  business_impact: string;
  recommended_action: string;
  suggested_replacement_clause: string;
  evidence_confidence: EvidenceConfidence;
  evidence_verified: boolean;
  fact_vs_interpretation: string;
  is_missing_clause_finding: boolean;
  checked_scope: string | null;
  requires_manual_review: boolean;
  user_verified: boolean | null;
  char_start: number | null;
  char_end: number | null;
}

export interface ClauseAnalysis {
  id: string;
  clause_number: string | null;
  section_heading: string | null;
  page_number: number | null;
  category: string;
  original_clause: string;
  risk_level: RiskSeverity;
  explanation: string;
  suggested_revised_wording: string;
  ai_revision_disclaimer: string;
  char_start: number | null;
  char_end: number | null;
}

export interface ComplianceChecklistItem {
  id: string;
  requirement: string;
  category: string;
  status: ChecklistStatus;
  checked_scope: string;
  evidence_reference: string | null;
  notes: string;
}

export interface OverallRiskAssessment {
  overall_score: number;
  risk_tier: RiskSeverity;
  contributing_factors: string[];
  summary_rationale: string;
  disclaimer: string;
}

export interface RuleValidationSignals {
  detected_dates: string[];
  detected_amounts: string[];
  inconsistent_dates_warnings: string[];
  total_clauses_segmented: number;
}

export interface ContractAnalysisResponse {
  contract_id: string;
  metadata: DocumentMetadata;
  pages: DocumentPage[];
  full_text: string;
  key_information: KeyContractInformation;
  summary: ContractSummary;
  risk_findings: RiskFinding[];
  clauses: ClauseAnalysis[];
  compliance_checklist: ComplianceChecklistItem[];
  overall_risk: OverallRiskAssessment;
  rule_signals: RuleValidationSignals;
  ai_provider_used: string;
  ai_model_used: string;
  analyzed_at: string;
}

export interface ComparisonClauseDiff {
  id: string;
  topic: string;
  change_type: 'added' | 'removed' | 'modified' | 'unchanged';
  severity_impact: RiskSeverity;
  contract_a_excerpt: string | null;
  contract_b_excerpt: string | null;
  contract_a_ref: string | null;
  contract_b_ref: string | null;
  analysis: string;
  recommendation: string;
}

export interface ContractComparisonResponse {
  comparison_id: string;
  contract_a_id: string;
  contract_b_id: string;
  contract_a_name: string;
  contract_b_name: string;
  executive_diff_summary: string;
  payment_terms_diff: string;
  liability_diff: string;
  termination_diff: string;
  obligations_diff: string;
  overall_risk_delta: string;
  contract_a_risk_score: number;
  contract_b_risk_score: number;
  clause_diffs: ComparisonClauseDiff[];
  compared_at: string;
}

export interface HealthStatus {
  status: string;
  ai_provider: string;
  ai_model: string;
  ai_configured: boolean;
  max_file_size_mb: number;
  default_checklist: string[];
  disclosure: string;
}

export interface DashboardSummary {
  total_contracts: number;
  severity_counts: Record<RiskSeverity, number>;
  risk_distribution: { name: RiskSeverity; value: number }[];
  contract_categories: { category: string; count: number }[];
  most_frequent_risks: { title: string; count: number }[];
  recent_activity: {
    contract_id: string;
    filename: string;
    contract_type: string;
    contract_category: string;
    page_count: number;
    overall_score: number;
    risk_tier: RiskSeverity;
    findings_count: number;
    severity_breakdown: Record<RiskSeverity, number>;
    analyzed_at: string;
  }[];
}
