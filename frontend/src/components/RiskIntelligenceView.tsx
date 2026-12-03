import React, { useMemo, useState } from 'react';
import { CheckCircle2, Flag, MapPin, Search } from 'lucide-react';
import type { ContractAnalysisResponse, RiskSeverity } from '../types/contract';
import { ConfidenceBadge, SeverityBadge } from './SeverityBadge';

interface Props {
  contracts: ContractAnalysisResponse[];
  onVerifyFinding: (contractId: string, findingId: string, verified: boolean) => Promise<void>;
  onJumpToContract: (contractId: string) => void;
}

export const RiskIntelligenceView: React.FC<Props> = ({
  contracts,
  onVerifyFinding,
  onJumpToContract,
}) => {
  const [severityFilter, setSeverityFilter] = useState<'ALL' | RiskSeverity>('ALL');
  const [query, setQuery] = useState('');

  const allFindings = useMemo(() => {
    return contracts.flatMap((c) =>
      c.risk_findings.map((f) => ({
        contractId: c.contract_id,
        filename: c.metadata.filename,
        finding: f,
      }))
    );
  }, [contracts]);

  const filtered = allFindings.filter(({ filename, finding }) => {
    if (severityFilter !== 'ALL' && finding.severity !== severityFilter) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      return (
        finding.risk_title.toLowerCase().includes(q) ||
        finding.original_clause.toLowerCase().includes(q) ||
        finding.ai_explanation.toLowerCase().includes(q) ||
        filename.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Evidence-Backed Risk Intelligence</h2>
          <p className="text-xs text-slate-600">
            Cross-session risk register with verifiable document excerpts, business impact, and
            human verification controls.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search risk title or clause..."
              className="pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs w-60 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          {(['ALL', 'Critical', 'High', 'Medium', 'Low'] as const).map((sev) => (
            <button
              key={sev}
              type="button"
              onClick={() => setSeverityFilter(sev)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                severityFilter === sev
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {sev}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          No risk findings match the current filter criteria.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map(({ contractId, filename, finding }) => (
            <div
              key={`${contractId}-${finding.id}`}
              className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <SeverityBadge severity={finding.severity} />
                  <ConfidenceBadge confidence={finding.evidence_confidence} />
                  <span className="text-xs font-semibold text-blue-700">{filename}</span>
                  <span className="text-xs text-slate-500 inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {finding.page_number ? `Page ${finding.page_number}` : 'Document Scope'}
                    {finding.section_heading ? ` • ${finding.section_heading}` : ''}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onJumpToContract(contractId)}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
                >
                  Open in Document Viewer →
                </button>
              </div>

              <h3 className="text-base font-bold text-slate-900">{finding.risk_title}</h3>

              <blockquote className="p-3 rounded-lg bg-slate-50 border-l-4 border-amber-500 text-xs text-slate-800 italic">
                "{finding.original_clause}"
              </blockquote>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <strong className="block text-slate-900 mb-1">What is wrong</strong>
                  <span className="text-slate-700">{finding.ai_explanation}</span>
                </div>
                <div className="p-3 rounded-lg bg-red-50/50 border border-red-200">
                  <strong className="block text-red-900 mb-1">Business Impact</strong>
                  <span className="text-slate-700">{finding.business_impact}</span>
                </div>
                <div className="p-3 rounded-lg bg-blue-50/50 border border-blue-200">
                  <strong className="block text-blue-950 mb-1">Recommended Next Step</strong>
                  <span className="text-slate-700">{finding.recommended_action}</span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1 text-xs">
                <button
                  type="button"
                  onClick={() => onVerifyFinding(contractId, finding.id, true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 text-white hover:bg-emerald-700 font-medium cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Verify
                </button>
                <button
                  type="button"
                  onClick={() => onVerifyFinding(contractId, finding.id, false)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-200 text-slate-800 hover:bg-slate-300 font-medium cursor-pointer"
                >
                  <Flag className="w-3.5 h-3.5" /> Flag for Legal Review
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
