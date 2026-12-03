import React from 'react';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import { api } from '../api/client';
import type { ContractAnalysisResponse, ContractComparisonResponse } from '../types/contract';
import { SeverityBadge } from './SeverityBadge';

interface Props {
  contracts: ContractAnalysisResponse[];
  comparisons: ContractComparisonResponse[];
}

export const ReportsView: React.FC<Props> = ({ contracts, comparisons }) => {
  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
        <h2 className="text-lg font-bold text-slate-900">Enterprise Reports & Export Center</h2>
        <p className="text-sm text-slate-600 mt-1">
          Download executive PDF intelligence reports, structured CSV risk registers, and
          contract comparison reports for stakeholder review.
        </p>

        {contracts.length === 0 ? (
          <div className="mt-6 p-8 rounded-xl bg-slate-50 border border-dashed border-slate-300 text-center text-sm text-slate-500">
            No analyzed contracts in the current session yet.
          </div>
        ) : (
          <div className="mt-5 divide-y divide-slate-100">
            {contracts.map((c) => (
              <div
                key={c.contract_id}
                className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    <FileText className="w-4 h-4 text-blue-600" />
                    <span className="font-semibold text-slate-900 text-sm">
                      {c.metadata.filename}
                    </span>
                    <SeverityBadge severity={c.overall_risk.risk_tier} />
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {c.key_information.contract_type} • {c.metadata.page_count} pages •{' '}
                    {c.risk_findings.length} risk findings • Score {c.overall_risk.overall_score}
                    /100
                  </p>
                  <p className="text-xs text-slate-600 mt-2 max-w-3xl line-clamp-2">
                    {c.summary.executive_summary}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={api.getContractPdfUrl(c.contract_id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                  >
                    <Download className="w-3.5 h-3.5" /> PDF Report
                  </a>
                  <a
                    href={api.getContractCsvUrl(c.contract_id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" /> CSV Findings
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {comparisons.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
          <h3 className="text-base font-bold text-slate-900 mb-3">
            Contract Comparison Reports
          </h3>
          <div className="divide-y divide-slate-100">
            {comparisons.map((cmp) => (
              <div
                key={cmp.comparison_id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="text-sm font-semibold text-slate-900">
                    {cmp.contract_a_name} vs. {cmp.contract_b_name}
                  </div>
                  <div className="text-xs text-slate-500">
                    Risk Score: {cmp.contract_a_risk_score}/100 → {cmp.contract_b_risk_score}/100 •{' '}
                    {cmp.clause_diffs.length} clause diffs
                  </div>
                </div>
                <a
                  href={api.getComparisonPdfUrl(cmp.comparison_id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shrink-0"
                >
                  <Download className="w-3.5 h-3.5" /> Comparison PDF
                </a>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
