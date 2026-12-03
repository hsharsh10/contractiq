import React, { useEffect, useState } from 'react';
import { BookOpen, Loader2, Search } from 'lucide-react';
import { api } from '../api/client';
import type { ClauseAnalysis, ContractAnalysisResponse } from '../types/contract';
import { SeverityBadge } from './SeverityBadge';

interface Props {
  contracts: ContractAnalysisResponse[];
}

export const ClauseLibraryView: React.FC<Props> = ({ contracts }) => {
  const [query, setQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState('');
  const [results, setResults] = useState<
    {
      contract_id: string;
      filename: string;
      clause: ClauseAnalysis;
      similarity_score?: number;
    }[]
  >([]);
  const [loading, setLoading] = useState(false);

  const runSearch = async () => {
    setLoading(true);
    try {
      const data = await api.searchClauses({
        query,
        risk_level: riskFilter || undefined,
      });
      setResults(data);
    } catch {
      // fallback to local list
      const fallback = contracts.flatMap((c) =>
        c.clauses.map((cl) => ({
          contract_id: c.contract_id,
          filename: c.metadata.filename,
          clause: cl,
        }))
      );
      setResults(fallback);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runSearch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contracts.length, riskFilter]);

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-blue-600" />
              Semantic Clause Library
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Search extracted clauses across analyzed session contracts using semantic embeddings
              and compare against AI-suggested revisions.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && runSearch()}
                placeholder="Semantic search (e.g., limitation of liability)..."
                className="pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <select
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
            >
              <option value="">All Risk Levels</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
            <button
              type="button"
              onClick={runSearch}
              className="px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Search'}
            </button>
          </div>
        </div>
      </div>

      {results.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          No clauses available in the current session. Analyse a contract to populate the Clause
          Library.
        </div>
      ) : (
        <div className="space-y-4">
          {results.map(({ contract_id, filename, clause, similarity_score }) => (
            <div
              key={`${contract_id}-${clause.id}`}
              className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded bg-slate-900 text-white text-xs font-semibold">
                    {clause.category}
                  </span>
                  <span className="text-xs font-semibold text-blue-700">{filename}</span>
                  <span className="text-xs text-slate-500">
                    {clause.section_heading || clause.clause_number}
                    {clause.page_number ? ` • Page ${clause.page_number}` : ''}
                  </span>
                  {typeof similarity_score === 'number' && (
                    <span className="text-[11px] px-2 py-0.5 rounded bg-violet-50 text-violet-700 border border-violet-200">
                      Match: {(similarity_score * 100).toFixed(0)}%
                    </span>
                  )}
                </div>
                <SeverityBadge severity={clause.risk_level} />
              </div>
              <p className="text-xs text-slate-600">{clause.explanation}</p>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="font-semibold text-slate-500 mb-1 uppercase text-[10px]">
                    Original Clause
                  </div>
                  <p className="text-slate-800 leading-relaxed">{clause.original_clause}</p>
                </div>
                <div className="p-3 rounded-lg bg-emerald-50/50 border border-emerald-200">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold text-emerald-900 uppercase text-[10px]">
                      Suggested Revision
                    </span>
                    <span className="text-[10px] text-emerald-800">AI Suggestion — Legal Review Required</span>
                  </div>
                  <p className="text-slate-800 leading-relaxed">
                    {clause.suggested_revised_wording}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
