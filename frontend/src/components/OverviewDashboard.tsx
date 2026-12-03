import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  FileText,
  ShieldAlert,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { DashboardSummary, RiskSeverity } from '../types/contract';
import { SeverityBadge } from './SeverityBadge';

const SEVERITY_COLORS: Record<RiskSeverity, string> = {
  Critical: '#dc2626',
  High: '#ea580c',
  Medium: '#d97706',
  Low: '#2563eb',
};

interface Props {
  summary: DashboardSummary | null;
  onQuickUpload: () => void;
  onSelectContract: (contractId: string) => void;
}

export const OverviewDashboard: React.FC<Props> = ({
  summary,
  onQuickUpload,
  onSelectContract,
}) => {
  const totalContracts = summary?.total_contracts ?? 0;
  const counts = summary?.severity_counts ?? { Critical: 0, High: 0, Medium: 0, Low: 0 };
  const pieData = (summary?.risk_distribution ?? []).filter((d) => d.value > 0);

  return (
    <div className="space-y-6">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
            <span>Session Contracts</span>
            <FileText className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-2 text-3xl font-bold text-slate-900">{totalContracts}</div>
          <p className="mt-1 text-xs text-slate-500">Analyzed in active session</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
            <span>Critical Risks</span>
            <ShieldAlert className="w-4 h-4 text-red-600" />
          </div>
          <div className="mt-2 text-3xl font-bold text-red-600">{counts.Critical}</div>
          <p className="mt-1 text-xs text-slate-500">Immediate legal attention</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
            <span>High-Risk Clauses</span>
            <AlertTriangle className="w-4 h-4 text-orange-600" />
          </div>
          <div className="mt-2 text-3xl font-bold text-orange-600">{counts.High}</div>
          <p className="mt-1 text-xs text-slate-500">Material commercial exposure</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
            <span>Medium Risks</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 text-3xl font-bold text-amber-600">{counts.Medium}</div>
          <p className="mt-1 text-xs text-slate-500">Negotiable provisions</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
            <span>Low Risks</span>
            <ShieldCheck className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-2 text-3xl font-bold text-blue-600">{counts.Low}</div>
          <p className="mt-1 text-xs text-slate-500">Minor clarifications</p>
        </div>
      </div>

      {totalContracts === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-slate-900 text-white flex items-center justify-center mb-4">
            <Upload className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900">
            No Contracts Analyzed in This Session Yet
          </h3>
          <p className="mt-2 text-sm text-slate-600 max-w-xl mx-auto">
            Contract IQ processes documents temporarily in active session memory without hardcoded
            metrics. Upload a PDF, DOCX, or TXT contract to generate evidence-backed risk findings,
            executive summaries, and clause intelligence.
          </p>
          <button
            onClick={onQuickUpload}
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            Analyse Your First Contract
          </button>
        </div>
      ) : (
        <>
          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
              <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wider mb-4">
                Risk Severity Distribution
              </h3>
              <div className="h-64">
                {pieData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={90}
                        paddingAngle={3}
                      >
                        {pieData.map((entry) => (
                          <Cell
                            key={entry.name}
                            fill={SEVERITY_COLORS[entry.name]}
                          />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-sm text-slate-400">
                    No risk findings recorded yet.
                  </div>
                )}
              </div>
              <div className="flex flex-wrap justify-center gap-4 mt-2">
                {(['Critical', 'High', 'Medium', 'Low'] as RiskSeverity[]).map((sev) => (
                  <div key={sev} className="flex items-center gap-1.5 text-xs text-slate-600">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: SEVERITY_COLORS[sev] }}
                    />
                    <span>
                      {sev}: {counts[sev]}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
              <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wider mb-4">
                Contract Categories Analysed
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={summary?.contract_categories ?? []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="category" tick={{ fontSize: 12, fill: '#475569' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#2563eb" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Bottom Row: Frequent Risks + Recent Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
              <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wider mb-4">
                Most Frequently Detected Risks
              </h3>
              <ul className="space-y-3">
                {(summary?.most_frequent_risks ?? []).map((item) => (
                  <li
                    key={item.title}
                    className="flex items-center justify-between text-sm py-2 border-b border-slate-100 last:border-0"
                  >
                    <span className="text-slate-700 font-medium truncate pr-3">{item.title}</span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 text-xs font-semibold">
                      {item.count}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
              <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wider mb-4">
                Recent Contract Analysis Activity
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500 uppercase">
                      <th className="pb-3 font-semibold">Document</th>
                      <th className="pb-3 font-semibold">Category</th>
                      <th className="pb-3 font-semibold">Risk Score</th>
                      <th className="pb-3 font-semibold">Tier</th>
                      <th className="pb-3 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(summary?.recent_activity ?? []).map((act) => (
                      <tr key={act.contract_id} className="hover:bg-slate-50/80">
                        <td className="py-3 font-medium text-slate-900">{act.filename}</td>
                        <td className="py-3 text-slate-600">{act.contract_category}</td>
                        <td className="py-3 font-mono text-slate-800">{act.overall_score}/100</td>
                        <td className="py-3">
                          <SeverityBadge severity={act.risk_tier} />
                        </td>
                        <td className="py-3 text-right">
                          <button
                            onClick={() => onSelectContract(act.contract_id)}
                            className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 font-medium text-xs cursor-pointer"
                          >
                            Inspect <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
