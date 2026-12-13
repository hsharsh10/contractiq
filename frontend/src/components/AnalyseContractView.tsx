import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckSquare,
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
  Plus,
  ShieldAlert,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { api } from '../api/client';
import type { ContractAnalysisResponse, HealthStatus, RiskSeverity } from '../types/contract';
import { AnalyzingMemeLoader } from './AnalyzingMemeLoader';
import { DocumentIntelligenceView } from './DocumentIntelligenceView';
import { ChecklistBadge, SeverityBadge } from './SeverityBadge';

interface Props {
  health: HealthStatus | null;
  activeAnalysis: ContractAnalysisResponse | null;
  onAnalysisComplete: (analysis: ContractAnalysisResponse) => void;
  onVerifyFinding: (contractId: string, findingId: string, verified: boolean) => Promise<void>;
}

type ResultTab = 'intelligence' | 'summary' | 'clauses' | 'checklist' | 'assessment';

const SEVERITY_COLORS: Record<RiskSeverity, string> = {
  Critical: '#dc2626',
  High: '#ea580c',
  Medium: '#d97706',
  Low: '#2563eb',
};

export const AnalyseContractView: React.FC<Props> = ({
  health,
  activeAnalysis,
  onAnalysisComplete,
  onVerifyFinding,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ResultTab>('intelligence');
  const [checklist, setChecklist] = useState<string[]>(
    health?.default_checklist ?? [
      'Confidentiality & Non-Disclosure Obligations',
      'Limitation of Liability Cap',
      'Mutual Indemnification',
      'Termination for Cause & Convenience Notice',
      'Governing Law & Jurisdiction',
      'Dispute Resolution Mechanism',
      'Intellectual Property Ownership & Licensing',
      'Payment Terms, Invoicing & Late Fee Cap',
    ]
  );
  const [newChecklistItem, setNewChecklistItem] = useState('');
  const [showChecklistEditor, setShowChecklistEditor] = useState(false);

  const maxMb = health?.max_file_size_mb ?? 20;

  const validateAndSelectFile = (file: File) => {
    setError(null);
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!ext || !['pdf', 'docx', 'txt'].includes(ext)) {
      setError('Unsupported file format. Please upload a PDF, DOCX, or TXT contract.');
      return;
    }
    if (file.size > maxMb * 1024 * 1024) {
      setError(`File exceeds the ${maxMb} MB maximum upload limit.`);
      return;
    }
    setSelectedFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) validateAndSelectFile(file);
  };

  const handleRunAnalysis = async () => {
    if (!selectedFile) return;
    setIsAnalyzing(true);
    setError(null);
    try {
      const result = await api.analyzeContract(selectedFile, checklist);
      onAnalysisComplete(result);
      setActiveTab('intelligence');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Contract analysis failed.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const addChecklistItem = () => {
    const trimmed = newChecklistItem.trim();
    if (trimmed && !checklist.includes(trimmed)) {
      setChecklist([...checklist, trimmed]);
      setNewChecklistItem('');
    }
  };

  const severityDistribution = activeAnalysis
    ? (['Critical', 'High', 'Medium', 'Low'] as RiskSeverity[])
        .map((sev) => ({
          name: sev,
          value: activeAnalysis.risk_findings.filter((f) => f.severity === sev).length,
        }))
        .filter((d) => d.value > 0)
    : [];

  return (
    <div className="space-y-6">
      {/* Smart Upload Card */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Smart Contract Upload & AI Analysis</h2>
            <p className="text-sm text-slate-600">
              Upload PDF, DOCX, or TXT contracts (up to {maxMb} MB). Scanned PDFs are automatically
              processed via OCR where available.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowChecklistEditor(!showChecklistEditor)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <CheckSquare className="w-4 h-4 text-blue-600" />
            Configure Review Checklist ({checklist.length})
          </button>
        </div>

        {showChecklistEditor && (
          <div className="mb-5 p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                Configurable Business Review Checklist
              </span>
              <span className="text-[11px] text-slate-500">
                Checked across full document scope (not formal legal certification)
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {checklist.map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-slate-200 text-xs text-slate-700"
                >
                  {item}
                  <button
                    type="button"
                    onClick={() => setChecklist(checklist.filter((c) => c !== item))}
                    className="text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newChecklistItem}
                onChange={(e) => setNewChecklistItem(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addChecklistItem()}
                placeholder="Add custom checklist requirement (e.g., SLA Uptime Guarantee)..."
                className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="button"
                onClick={addChecklistItem}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
          </div>
        )}

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-8 text-center transition cursor-pointer ${
            dragActive
              ? 'border-blue-600 bg-blue-50/50'
              : 'border-slate-300 hover:border-blue-400 bg-slate-50/60'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,.txt"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) validateAndSelectFile(f);
            }}
          />
          <UploadCloud className="w-10 h-10 text-blue-600 mx-auto mb-3" />
          {selectedFile ? (
            <div>
              <p className="text-sm font-semibold text-slate-900">{selectedFile.name}</p>
              <p className="text-xs text-slate-500 mt-1">
                {(selectedFile.size / 1024).toFixed(1)} KB • Ready for AI & NLP extraction
              </p>
            </div>
          ) : (
            <div>
              <p className="text-sm font-semibold text-slate-800">
                Drag and drop your contract here, or click to browse
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Supports PDF (text & scanned), DOCX, and TXT
              </p>
            </div>
          )}
        </div>

        {error && (
          <div className="mt-4 p-4 rounded-xl bg-red-50 border border-red-200 flex items-start gap-3 text-sm text-red-800">
            <ShieldAlert className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Analysis Error</p>
              <p className="text-xs mt-0.5">{error}</p>
            </div>
          </div>
        )}

        <AnalyzingMemeLoader isAnalyzing={isAnalyzing} filename={selectedFile?.name} />

        <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-slate-500">
            {health?.disclosure ??
              'Documents are processed in active session memory only and never stored in a database.'}
          </p>
          <button
            type="button"
            disabled={!selectedFile || isAnalyzing}
            onClick={handleRunAnalysis}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer shrink-0"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Analysing Contract...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Run Contract IQ Analysis
              </>
            )}
          </button>
        </div>
      </div>

      {/* Dedicated Analysis Results Interface */}
      {activeAnalysis && (
        <div className="space-y-5">
          {/* Result Header & Quick Export */}
          <div className="bg-slate-900 text-white rounded-xl p-6 shadow-sm">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="px-2.5 py-0.5 rounded bg-blue-600/30 border border-blue-400/30 text-blue-200 text-xs font-semibold">
                    {activeAnalysis.key_information.contract_type}
                  </span>
                  <span className="px-2.5 py-0.5 rounded bg-slate-800 text-slate-300 text-xs">
                    {activeAnalysis.metadata.page_count} Pages •{' '}
                    {activeAnalysis.metadata.word_count.toLocaleString()} Words
                  </span>
                  <SeverityBadge severity={activeAnalysis.overall_risk.risk_tier} />
                </div>
                <h2 className="mt-2 text-xl font-bold flex items-center gap-2">
                  <FileText className="w-5 h-5 text-blue-400" />
                  {activeAnalysis.metadata.filename}
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Analysed via {activeAnalysis.ai_provider_used} ({activeAnalysis.ai_model_used}) •{' '}
                  {activeAnalysis.risk_findings.length} Risk Findings •{' '}
                  {activeAnalysis.clauses.length} Key Clauses Extracted
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-center">
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">
                    Operational Risk Score
                  </div>
                  <div className="text-xl font-bold text-white">
                    {activeAnalysis.overall_risk.overall_score}
                    <span className="text-xs text-slate-400 font-normal"> / 100</span>
                  </div>
                </div>
                <a
                  href={api.getContractPdfUrl(activeAnalysis.contract_id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition"
                >
                  <Download className="w-4 h-4" /> PDF Report
                </a>
                <a
                  href={api.getContractCsvUrl(activeAnalysis.contract_id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-xs font-semibold transition"
                >
                  <FileSpreadsheet className="w-4 h-4" /> Export CSV
                </a>
              </div>
            </div>

            {/* Sub-navigation Tabs */}
            <div className="mt-6 flex flex-wrap gap-2 border-t border-slate-800 pt-4">
              {(
                [
                  ['intelligence', 'Side-by-Side Risk Intelligence'],
                  ['summary', 'Executive Summary & Key Info'],
                  ['clauses', 'Clause-by-Clause Comparison'],
                  ['checklist', 'Compliance & Missing Clauses'],
                  ['assessment', 'Overall Risk Assessment'],
                ] as [ResultTab, string][]
              ).map(([tabKey, label]) => (
                <button
                  key={tabKey}
                  type="button"
                  onClick={() => setActiveTab(tabKey)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    activeTab === tabKey
                      ? 'bg-white text-slate-900'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Tab Content */}
          {activeTab === 'intelligence' && (
            <DocumentIntelligenceView
              analysis={activeAnalysis}
              onVerifyFinding={(findingId, verified) =>
                onVerifyFinding(activeAnalysis.contract_id, findingId, verified)
              }
            />
          )}

          {activeTab === 'summary' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 space-y-5">
                <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
                  <h3 className="text-base font-bold text-slate-900 mb-3">Executive Summary</h3>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {activeAnalysis.summary.executive_summary}
                  </p>
                </div>

                <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
                  <h3 className="text-base font-bold text-slate-900">
                    Obligations, Commitments & Responsibilities
                  </h3>
                  <div>
                    <h4 className="text-xs font-semibold uppercase text-slate-500 mb-2">
                      Key Contractual Obligations
                    </h4>
                    <ul className="list-disc pl-5 space-y-1 text-sm text-slate-700">
                      {activeAnalysis.summary.key_obligations.map((o, i) => (
                        <li key={i}>{o}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold uppercase text-slate-500 mb-2">
                      Financial Commitments
                    </h4>
                    <ul className="list-disc pl-5 space-y-1 text-sm text-slate-700">
                      {activeAnalysis.summary.financial_commitments.map((f, i) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold uppercase text-slate-500 mb-2">
                      Termination & Renewal Overview
                    </h4>
                    <p className="text-sm text-slate-700">
                      {activeAnalysis.summary.termination_renewal_overview}
                    </p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
                <h3 className="text-base font-bold text-slate-900 mb-4">
                  Extracted Key Contract Information
                </h3>
                <dl className="divide-y divide-slate-100 text-xs">
                  {[
                    ['Parties Involved', activeAnalysis.key_information.parties_involved.join(', '), null],
                    ['Effective Date', activeAnalysis.key_information.effective_date.value, activeAnalysis.key_information.effective_date],
                    ['Expiration Date', activeAnalysis.key_information.expiration_date.value, activeAnalysis.key_information.expiration_date],
                    ['Duration', activeAnalysis.key_information.contract_duration.value, activeAnalysis.key_information.contract_duration],
                    ['Payment Terms', activeAnalysis.key_information.payment_terms.value, activeAnalysis.key_information.payment_terms],
                    ['Renewal Conditions', activeAnalysis.key_information.renewal_conditions.value, activeAnalysis.key_information.renewal_conditions],
                    ['Termination', activeAnalysis.key_information.termination_conditions.value, activeAnalysis.key_information.termination_conditions],
                    ['Confidentiality', activeAnalysis.key_information.confidentiality_obligations.value, activeAnalysis.key_information.confidentiality_obligations],
                    ['Liability Limitations', activeAnalysis.key_information.liability_limitations.value, activeAnalysis.key_information.liability_limitations],
                    ['Indemnification', activeAnalysis.key_information.indemnification_clauses.value, activeAnalysis.key_information.indemnification_clauses],
                    ['Governing Law', activeAnalysis.key_information.governing_law_jurisdiction.value, activeAnalysis.key_information.governing_law_jurisdiction],
                    ['Dispute Resolution', activeAnalysis.key_information.dispute_resolution.value, activeAnalysis.key_information.dispute_resolution],
                    ['Intellectual Property', activeAnalysis.key_information.intellectual_property_rights.value, activeAnalysis.key_information.intellectual_property_rights],
                  ].map(([label, val, fieldObj]) => {
                    const ref = fieldObj as { page_number?: number | null; section_reference?: string | null } | null;
                    return (
                      <div key={String(label)} className="py-2.5 flex justify-between gap-4">
                        <dt className="font-semibold text-slate-600 shrink-0">{String(label)}</dt>
                        <dd className="text-right text-slate-900">
                          <div>{val ? String(val) : 'Not specified in document'}</div>
                          {ref && (ref.page_number || ref.section_reference) && (
                            <div className="text-[11px] text-blue-600 mt-0.5">
                              {ref.page_number ? `Page ${ref.page_number}` : ''}{' '}
                              {ref.section_reference ? `• ${ref.section_reference}` : ''}
                            </div>
                          )}
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              </div>
            </div>
          )}

          {activeTab === 'clauses' && (
            <div className="space-y-4">
              {activeAnalysis.clauses.map((clause) => (
                <div
                  key={clause.id}
                  className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded bg-slate-900 text-white text-xs font-semibold">
                        {clause.category}
                      </span>
                      <span className="text-xs font-semibold text-slate-700">
                        {clause.section_heading || clause.clause_number || 'Contract Clause'}
                      </span>
                      {clause.page_number && (
                        <span className="text-xs text-slate-500">• Page {clause.page_number}</span>
                      )}
                    </div>
                    <SeverityBadge severity={clause.risk_level} />
                  </div>

                  <p className="text-xs text-slate-600">{clause.explanation}</p>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                      <div className="text-[11px] font-semibold uppercase text-slate-500 mb-1.5">
                        Original Contract Clause
                      </div>
                      <p className="text-xs text-slate-800 leading-relaxed whitespace-pre-wrap">
                        {clause.original_clause}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-lg bg-emerald-50/50 border border-emerald-200">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[11px] font-semibold uppercase text-emerald-900">
                          AI-Suggested Revised Wording
                        </span>
                        <span className="text-[10px] font-medium text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
                          Requires Legal Review
                        </span>
                      </div>
                      <p className="text-xs text-slate-800 leading-relaxed whitespace-pre-wrap">
                        {clause.suggested_revised_wording}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'checklist' && (
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
              <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  This checklist evaluates internal business review criteria against the uploaded
                  document text. It does <strong>not</strong> constitute formal legal or regulatory
                  compliance certification.
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500 uppercase">
                      <th className="pb-3 font-semibold">Requirement</th>
                      <th className="pb-3 font-semibold">Status</th>
                      <th className="pb-3 font-semibold">Scope Checked</th>
                      <th className="pb-3 font-semibold">Notes / Reference</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {activeAnalysis.compliance_checklist.map((item) => (
                      <tr key={item.id}>
                        <td className="py-3 font-semibold text-slate-900 pr-4">{item.requirement}</td>
                        <td className="py-3 pr-4">
                          <ChecklistBadge status={item.status} />
                        </td>
                        <td className="py-3 text-slate-600 pr-4">{item.checked_scope}</td>
                        <td className="py-3 text-slate-700">
                          {item.evidence_reference ? (
                            <span className="font-medium text-blue-700 block">
                              {item.evidence_reference}
                            </span>
                          ) : null}
                          {item.notes}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'assessment' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-slate-900">Overall Risk Assessment</h3>
                  <SeverityBadge severity={activeAnalysis.overall_risk.risk_tier} />
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {activeAnalysis.overall_risk.summary_rationale}
                </p>
                <div>
                  <h4 className="text-xs font-semibold uppercase text-slate-500 mb-2">
                    Contributing Risk Factors
                  </h4>
                  <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700">
                    {activeAnalysis.overall_risk.contributing_factors.map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                </div>
                <div className="p-3 rounded-lg bg-slate-100 text-xs text-slate-600">
                  {activeAnalysis.overall_risk.disclaimer}
                </div>
              </div>

              <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
                <h3 className="text-base font-bold text-slate-900 mb-3">
                  Contract Risk Distribution
                </h3>
                <div className="h-56">
                  {severityDistribution.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={severityDistribution}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={45}
                          outerRadius={80}
                        >
                          {severityDistribution.map((d) => (
                            <Cell key={d.name} fill={SEVERITY_COLORS[d.name]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-xs text-slate-400">
                      No risk findings detected.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
