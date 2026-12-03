import React, { useState } from 'react';
import { ArrowLeftRight, Download, Loader2, ShieldAlert } from 'lucide-react';
import { api } from '../api/client';
import type { ContractAnalysisResponse, ContractComparisonResponse } from '../types/contract';
import { SeverityBadge } from './SeverityBadge';

interface Props {
  contracts: ContractAnalysisResponse[];
  comparisons: ContractComparisonResponse[];
  onComparisonComplete: (comparison: ContractComparisonResponse) => void;
}

export const CompareContractsView: React.FC<Props> = ({
  contracts,
  comparisons,
  onComparisonComplete,
}) => {
  const [contractAId, setContractAId] = useState<string>(contracts[0]?.contract_id ?? '');
  const [contractBId, setContractBId] = useState<string>(contracts[1]?.contract_id ?? '');
  const [fileA, setFileA] = useState<File | null>(null);
  const [fileB, setFileB] = useState<File | null>(null);
  const [isComparing, setIsComparing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeComparison, setActiveComparison] = useState<ContractComparisonResponse | null>(
    comparisons[0] ?? null
  );

  const handleCompare = async () => {
    setError(null);
    if ((!contractAId && !fileA) || (!contractBId && !fileB)) {
      setError('Please select or upload both Contract A and Contract B to compare.');
      return;
    }
    setIsComparing(true);
    try {
      const res = await api.compareContracts({
        contractAId: fileA ? undefined : contractAId,
        contractBId: fileB ? undefined : contractBId,
        fileA: fileA ?? undefined,
        fileB: fileB ?? undefined,
      });
      onComparisonComplete(res);
      setActiveComparison(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Contract comparison failed.');
    } finally {
      setIsComparing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
        <h2 className="text-lg font-bold text-slate-900">Contract Comparison Engine</h2>
        <p className="text-sm text-slate-600 mt-1">
          Compare two contracts side-by-side to identify added/removed clauses, payment & liability
          shifts, termination changes, and overall risk delta.
        </p>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Contract A */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Contract A (Baseline)
            </div>
            <select
              value={contractAId}
              onChange={(e) => {
                setContractAId(e.target.value);
                setFileA(null);
              }}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
            >
              <option value="">-- Select from session contracts --</option>
              {contracts.map((c) => (
                <option key={c.contract_id} value={c.contract_id}>
                  {c.metadata.filename} (Score: {c.overall_risk.overall_score})
                </option>
              ))}
            </select>
            <div className="text-[11px] text-slate-500">Or upload new file:</div>
            <input
              type="file"
              accept=".pdf,.docx,.txt"
              onChange={(e) => setFileA(e.target.files?.[0] ?? null)}
              className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-slate-900 file:text-white file:text-xs file:font-semibold"
            />
          </div>

          {/* Contract B */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Contract B (Revised / Counterparty)
            </div>
            <select
              value={contractBId}
              onChange={(e) => {
                setContractBId(e.target.value);
                setFileB(null);
              }}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
            >
              <option value="">-- Select from session contracts --</option>
              {contracts.map((c) => (
                <option key={c.contract_id} value={c.contract_id}>
                  {c.metadata.filename} (Score: {c.overall_risk.overall_score})
                </option>
              ))}
            </select>
            <div className="text-[11px] text-slate-500">Or upload new file:</div>
            <input
              type="file"
              accept=".pdf,.docx,.txt"
              onChange={(e) => setFileB(e.target.files?.[0] ?? null)}
              className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-slate-900 file:text-white file:text-xs file:font-semibold"
            />
          </div>
        </div>

        {error && (
          <div className="mt-4 p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            disabled={isComparing}
            onClick={handleCompare}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
          >
            {isComparing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Comparing Contracts...
              </>
            ) : (
              <>
                <ArrowLeftRight className="w-4 h-4" /> Compare Contracts
              </>
            )}
          </button>
        </div>
      </div>

      {activeComparison && (
        <div className="space-y-5">
          <div className="bg-slate-900 text-white rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold">
                {activeComparison.contract_a_name} vs. {activeComparison.contract_b_name}
              </h3>
              <p className="text-xs text-slate-300 mt-1">
                Risk Score Delta: {activeComparison.contract_a_risk_score}/100 →{' '}
                {activeComparison.contract_b_risk_score}/100
              </p>
            </div>
            <a
              href={api.getComparisonPdfUrl(activeComparison.comparison_id)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-semibold"
            >
              <Download className="w-4 h-4" /> Download Comparison PDF
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              ['Executive Diff Summary', activeComparison.executive_diff_summary],
              ['Payment Terms Changes', activeComparison.payment_terms_diff],
              ['Liability Differences', activeComparison.liability_diff],
              ['Termination Differences', activeComparison.termination_diff],
              ['Obligations Changes', activeComparison.obligations_diff],
              ['Overall Risk Delta', activeComparison.overall_risk_delta],
            ].map(([title, content]) => (
              <div key={title} className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  {title}
                </h4>
                <p className="text-xs text-slate-800 leading-relaxed">{content}</p>
              </div>
            ))}
          </div>

          <div className="space-y-3">
            {activeComparison.clause_diffs.map((diff) => {
              const badgeColor =
                diff.change_type === 'added'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : diff.change_type === 'removed'
                  ? 'bg-red-50 text-red-700 border-red-200'
                  : diff.change_type === 'modified'
                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                  : 'bg-slate-100 text-slate-700 border-slate-200';
              return (
                <div
                  key={diff.id}
                  className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase border ${badgeColor}`}
                      >
                        {diff.change_type}
                      </span>
                      <h4 className="text-sm font-bold text-slate-900">{diff.topic}</h4>
                    </div>
                    <SeverityBadge severity={diff.severity_impact} />
                  </div>
                  <p className="text-xs text-slate-700">{diff.analysis}</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                      <div className="font-semibold text-slate-500 mb-1">
                        Contract A ({diff.contract_a_ref || 'N/A'})
                      </div>
                      <p className="text-slate-800 italic">
                        {diff.contract_a_excerpt || 'Not present in Contract A'}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-blue-50/40 border border-blue-200">
                      <div className="font-semibold text-blue-900 mb-1">
                        Contract B ({diff.contract_b_ref || 'N/A'})
                      </div>
                      <p className="text-slate-800 italic">
                        {diff.contract_b_excerpt || 'Not present in Contract B'}
                      </p>
                    </div>
                  </div>
                  <div className="text-xs text-blue-900 bg-blue-50/70 p-2.5 rounded-lg">
                    <strong>Recommendation:</strong> {diff.recommendation}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
