import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Eye,
  FileSearch,
  Flag,
  MapPin,
  Sparkles,
} from 'lucide-react';
import type { ContractAnalysisResponse, RiskFinding } from '../types/contract';
import { ConfidenceBadge, SeverityBadge } from './SeverityBadge';

interface Props {
  analysis: ContractAnalysisResponse;
  onVerifyFinding: (findingId: string, verified: boolean) => Promise<void>;
}

export const DocumentIntelligenceView: React.FC<Props> = ({ analysis, onVerifyFinding }) => {
  const [selectedFindingId, setSelectedFindingId] = useState<string | null>(
    analysis.risk_findings[0]?.id ?? null
  );
  const highlightRef = useRef<HTMLSpanElement | null>(null);
  const pageRefs = useRef<Record<number, HTMLDivElement | null>>({});

  const selectedFinding: RiskFinding | undefined = analysis.risk_findings.find(
    (f) => f.id === selectedFindingId
  );

  useEffect(() => {
    if (!selectedFinding) return;
    if (highlightRef.current) {
      highlightRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else if (selectedFinding.page_number && pageRefs.current[selectedFinding.page_number]) {
      pageRefs.current[selectedFinding.page_number]?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }
  }, [selectedFindingId, selectedFinding]);

  const renderPageTextWithHighlight = (pageNumber: number, text: string) => {
    if (
      !selectedFinding ||
      selectedFinding.is_missing_clause_finding ||
      !selectedFinding.original_clause
    ) {
      return <span>{text}</span>;
    }

    const excerpt = selectedFinding.original_clause.trim();
    // Try exact match in this page first
    const idx = text.indexOf(excerpt);
    if (idx !== -1) {
      return (
        <>
          <span>{text.slice(0, idx)}</span>
          <span
            ref={highlightRef}
            className="bg-amber-200/80 text-slate-950 px-1 py-0.5 rounded ring-2 ring-amber-500 font-medium"
          >
            {text.slice(idx, idx + excerpt.length)}
          </span>
          <span>{text.slice(idx + excerpt.length)}</span>
        </>
      );
    }

    // Fallback: match first 55 chars if page matches
    if (selectedFinding.page_number === pageNumber && excerpt.length > 20) {
      const prefix = excerpt.slice(0, 55);
      const pIdx = text.toLowerCase().indexOf(prefix.toLowerCase());
      if (pIdx !== -1) {
        const end = Math.min(text.length, pIdx + excerpt.length);
        return (
          <>
            <span>{text.slice(0, pIdx)}</span>
            <span
              ref={highlightRef}
              className="bg-amber-200/80 text-slate-950 px-1 py-0.5 rounded ring-2 ring-amber-500 font-medium"
            >
              {text.slice(pIdx, end)}
            </span>
            <span>{text.slice(end)}</span>
          </>
        );
      }
    }

    return <span>{text}</span>;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left Panel: Original Contract Document with Highlighted Clauses */}
      <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200 shadow-xs flex flex-col h-[760px]">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-900 text-white rounded-t-xl">
          <div className="flex items-center gap-2">
            <FileSearch className="w-4 h-4 text-blue-400" />
            <span className="text-sm font-semibold">Source Contract Document</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <span>{analysis.metadata.page_count} Pages</span>
            {analysis.metadata.ocr_applied && (
              <span className="px-2 py-0.5 rounded bg-violet-600/30 text-violet-200 border border-violet-400/30">
                OCR Applied
              </span>
            )}
          </div>
        </div>

        {/* Page Jump Pills */}
        <div className="px-4 py-2 border-b border-slate-200 bg-slate-50 flex items-center gap-1.5 overflow-x-auto">
          <span className="text-xs font-medium text-slate-500 mr-1">Jump to Page:</span>
          {analysis.pages.map((p) => (
            <button
              key={p.page_number}
              onClick={() =>
                pageRefs.current[p.page_number]?.scrollIntoView({ behavior: 'smooth' })
              }
              className={`px-2.5 py-1 rounded text-xs font-medium transition cursor-pointer ${
                selectedFinding?.page_number === p.page_number
                  ? 'bg-blue-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              p.{p.page_number}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6 custom-scrollbar bg-slate-50/40">
          {analysis.pages.map((page) => (
            <div
              key={page.page_number}
              ref={(el) => {
                pageRefs.current[page.page_number] = el;
              }}
              className="bg-white border border-slate-200 rounded-lg p-5 shadow-2xs"
            >
              <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100">
                <span className="text-xs font-mono font-semibold text-slate-500 uppercase">
                  Page {page.page_number} of {analysis.metadata.page_count}
                </span>
                {page.ocr_used && (
                  <span className="text-[11px] px-2 py-0.5 rounded bg-violet-50 text-violet-700 border border-violet-200">
                    OCR Extracted
                  </span>
                )}
              </div>
              <pre className="whitespace-pre-wrap font-sans text-[13px] leading-relaxed text-slate-800">
                {renderPageTextWithHighlight(page.page_number, page.text)}
              </pre>
            </div>
          ))}
        </div>
      </div>

      {/* Right Panel: Evidence-Backed Risk Findings */}
      <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200 shadow-xs flex flex-col h-[760px]">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-900 text-white rounded-t-xl">
          <div className="flex items-center gap-2">
            <Eye className="w-4 h-4 text-violet-400" />
            <span className="text-sm font-semibold">
              Evidence-Backed Risk Intelligence ({analysis.risk_findings.length})
            </span>
          </div>
          <span className="text-xs text-slate-300">Click finding to locate in document</span>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
          {analysis.risk_findings.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No material risk findings were flagged in this document.
            </div>
          ) : (
            analysis.risk_findings.map((finding) => {
              const isSelected = finding.id === selectedFindingId;
              return (
                <div
                  key={finding.id}
                  onClick={() => setSelectedFindingId(finding.id)}
                  className={`rounded-xl border p-4 transition cursor-pointer ${
                    isSelected
                      ? 'border-blue-600 bg-blue-50/30 ring-1 ring-blue-600/20'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <SeverityBadge severity={finding.severity} />
                        <ConfidenceBadge confidence={finding.evidence_confidence} />
                        {finding.evidence_verified ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3" /> Evidence Verified
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                            <AlertCircle className="w-3 h-3" /> Manual Review Required
                          </span>
                        )}
                      </div>
                      <h4 className="mt-2 text-sm font-bold text-slate-900">
                        {finding.risk_title}
                      </h4>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-blue-600" />
                          {finding.page_number ? `Page ${finding.page_number}` : 'Full Document Scope'}
                          {finding.section_heading ? ` • ${finding.section_heading}` : ''}
                          {finding.clause_number ? ` (Clause ${finding.clause_number})` : ''}
                        </span>
                      </div>
                    </div>
                    <ChevronRight
                      className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                        isSelected ? 'rotate-90 text-blue-600' : ''
                      }`}
                    />
                  </div>

                  {isSelected && (
                    <div className="mt-4 pt-3 border-t border-slate-200 space-y-3 text-xs">
                      {finding.is_missing_clause_finding && finding.checked_scope && (
                        <div className="p-2.5 rounded-lg bg-slate-100 text-slate-700">
                          <span className="font-semibold">Checked Scope: </span>
                          {finding.checked_scope}
                        </div>
                      )}

                      <div>
                        <span className="font-semibold text-slate-700 uppercase tracking-wider text-[11px]">
                          Original Clause Evidence
                        </span>
                        <blockquote className="mt-1 p-3 rounded-lg bg-slate-50 border-l-4 border-amber-500 text-slate-800 italic leading-relaxed">
                          "{finding.original_clause}"
                        </blockquote>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                          <span className="font-semibold text-slate-900 block mb-1">
                            AI Explanation
                          </span>
                          <p className="text-slate-700 leading-relaxed">{finding.ai_explanation}</p>
                        </div>
                        <div className="p-3 rounded-lg bg-red-50/50 border border-red-200/70">
                          <span className="font-semibold text-red-900 block mb-1">
                            Business Impact
                          </span>
                          <p className="text-slate-700 leading-relaxed">{finding.business_impact}</p>
                        </div>
                      </div>

                      {finding.fact_vs_interpretation && (
                        <div className="p-2.5 rounded-lg bg-violet-50/60 border border-violet-200 text-slate-700">
                          <span className="font-semibold text-violet-900">
                            Fact vs. AI Interpretation:{' '}
                          </span>
                          {finding.fact_vs_interpretation}
                        </div>
                      )}

                      <div className="p-3 rounded-lg bg-blue-50/60 border border-blue-200">
                        <span className="font-semibold text-blue-950 block mb-1">
                          Recommended Action
                        </span>
                        <p className="text-slate-800 leading-relaxed">{finding.recommended_action}</p>
                      </div>

                      <div className="p-3 rounded-lg bg-emerald-50/50 border border-emerald-200">
                        <div className="flex items-center justify-between mb-1">
                          <span className="inline-flex items-center gap-1 font-semibold text-emerald-950">
                            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                            Suggested Replacement Clause
                          </span>
                          <span className="text-[10px] font-medium text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
                            AI Suggestion — Legal Review Required
                          </span>
                        </div>
                        <p className="text-slate-800 leading-relaxed font-mono text-[11.5px]">
                          {finding.suggested_replacement_clause}
                        </p>
                      </div>

                      {/* Human Verification Controls */}
                      <div className="flex items-center justify-between pt-2">
                        <span className="text-slate-500">
                          Human Review Status:{' '}
                          <strong className="text-slate-800">
                            {finding.user_verified === true
                              ? 'Verified by Reviewer'
                              : finding.user_verified === false
                              ? 'Flagged for Legal Counsel'
                              : 'Pending Review'}
                          </strong>
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onVerifyFinding(finding.id, true);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 text-white hover:bg-emerald-700 font-medium cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Verify
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onVerifyFinding(finding.id, false);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-200 text-slate-800 hover:bg-slate-300 font-medium cursor-pointer"
                          >
                            <Flag className="w-3.5 h-3.5" /> Flag
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
