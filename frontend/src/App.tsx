import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  BookOpen,
  FileBarChart2,
  FileSearch,
  LayoutDashboard,
  Scale,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import { api } from './api/client';
import { AnalyseContractView } from './components/AnalyseContractView';
import { ClauseLibraryView } from './components/ClauseLibraryView';
import { CompareContractsView } from './components/CompareContractsView';
import { OverviewDashboard } from './components/OverviewDashboard';
import { ReportsView } from './components/ReportsView';
import { RiskIntelligenceView } from './components/RiskIntelligenceView';
import type {
  ContractAnalysisResponse,
  ContractComparisonResponse,
  DashboardSummary,
  HealthStatus,
} from './types/contract';

type NavKey =
  | 'overview'
  | 'analyse'
  | 'compare'
  | 'risks'
  | 'clauses'
  | 'reports';

const NAV_ITEMS: { key: NavKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard },
  { key: 'analyse', label: 'Analyse Contract', icon: FileSearch },
  { key: 'compare', label: 'Contract Comparison', icon: ArrowLeftRight },
  { key: 'risks', label: 'Risk Intelligence', icon: ShieldAlert },
  { key: 'clauses', label: 'Clause Library', icon: BookOpen },
  { key: 'reports', label: 'Reports', icon: FileBarChart2 },
];

export function App() {
  const [activeNav, setActiveNav] = useState<NavKey>('overview');
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [dashboard, setDashboard] = useState<DashboardSummary | null>(null);
  const [contracts, setContracts] = useState<ContractAnalysisResponse[]>([]);
  const [comparisons, setComparisons] = useState<ContractComparisonResponse[]>([]);
  const [activeAnalysis, setActiveAnalysis] = useState<ContractAnalysisResponse | null>(null);

  const refreshSessionData = useCallback(async () => {
    try {
      const [h, d, cList, cmpList] = await Promise.all([
        api.getHealth(),
        api.getDashboardSummary(),
        api.listContracts(),
        api.listComparisons(),
      ]);
      setHealth(h);
      setDashboard(d);
      setContracts(cList);
      setComparisons(cmpList);
    } catch {
      // Backend might be starting up
    }
  }, []);

  useEffect(() => {
    refreshSessionData();
  }, [refreshSessionData]);

  // Auto-retry while backend is waking up (e.g., Render free-tier cold start)
  useEffect(() => {
    if (health !== null) return;
    const timer = window.setInterval(() => {
      refreshSessionData();
    }, 4000);
    return () => window.clearInterval(timer);
  }, [health, refreshSessionData]);

  const handleAnalysisComplete = async (analysis: ContractAnalysisResponse) => {
    setActiveAnalysis(analysis);
    await refreshSessionData();
  };

  const handleVerifyFinding = async (contractId: string, findingId: string, verified: boolean) => {
    const updated = await api.verifyFinding(contractId, findingId, verified);
    if (activeAnalysis?.contract_id === contractId) {
      setActiveAnalysis(updated);
    }
    setContracts((prev) => prev.map((c) => (c.contract_id === contractId ? updated : c)));
  };

  const handleSelectContract = (contractId: string) => {
    const found = contracts.find((c) => c.contract_id === contractId);
    if (found) {
      setActiveAnalysis(found);
      setActiveNav('analyse');
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50 text-slate-900">
      {/* Dark Navy Sidebar */}
      <aside className="w-full lg:w-64 bg-slate-950 text-white flex flex-col shrink-0 border-r border-slate-800">
        <div className="p-6 border-b border-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center shadow-md">
              <Scale className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight block leading-none">
                Contract IQ
              </span>
              <span className="text-[10px] text-blue-300 uppercase tracking-widest font-medium">
                LegalTech AI
              </span>
            </div>
          </div>
          <p className="mt-3 text-[11px] text-slate-400 leading-snug">
            Understand Contracts. Identify Risks. Make Smarter Decisions.
          </p>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-x-auto lg:overflow-visible flex lg:flex-col gap-1">
          {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
            const active = activeNav === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setActiveNav(key)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800/80 text-[11px] text-slate-400 space-y-1.5 hidden lg:block">
          <div className="flex items-center justify-between">
            <span>AI Provider</span>
            <span className="text-slate-200 font-mono">
              {health ? health.ai_provider : 'gemini'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>Status</span>
            <span
              className={`font-semibold ${
                health === null
                  ? 'text-sky-400'
                  : health.ai_configured
                  ? 'text-emerald-400'
                  : 'text-amber-400'
              }`}
            >
              {health === null
                ? 'Waking up...'
                : health.ai_configured
                ? 'Connected'
                : 'Key Required'}
            </span>
          </div>
          <div className="text-[10px] text-slate-500 pt-1">
            Session-only memory • No DB storage
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              {NAV_ITEMS.find((n) => n.key === activeNav)?.label}
            </h1>
            <p className="text-xs text-slate-500">
              Evidence-Backed Contract Intelligence & Risk Governance
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveNav('analyse')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" /> Quick Upload
            </button>
          </div>
        </header>

        {/* AI Configuration Warning Banner if API key is missing */}
        {health && !health.ai_configured && (
          <div className="mx-6 mt-5 p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-xs text-amber-900">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">AI Provider Not Configured</p>
              <p className="mt-0.5">
                Contract IQ does not generate fake AI analysis. Set{' '}
                <code className="bg-amber-100 px-1.5 py-0.5 rounded font-mono">
                  GEMINI_API_KEY
                </code>{' '}
                in{' '}
                <code className="bg-amber-100 px-1.5 py-0.5 rounded font-mono">backend/.env</code>{' '}
                (or your Render environment variables) and restart the backend server to enable live
                contract analysis.
              </p>
            </div>
          </div>
        )}

        <main className="flex-1 p-6">
          {activeNav === 'overview' && (
            <OverviewDashboard
              summary={dashboard}
              onQuickUpload={() => setActiveNav('analyse')}
              onSelectContract={handleSelectContract}
            />
          )}

          {activeNav === 'analyse' && (
            <AnalyseContractView
              health={health}
              activeAnalysis={activeAnalysis}
              onAnalysisComplete={handleAnalysisComplete}
              onVerifyFinding={handleVerifyFinding}
            />
          )}

          {activeNav === 'compare' && (
            <CompareContractsView
              contracts={contracts}
              comparisons={comparisons}
              onComparisonComplete={async () => {
                await refreshSessionData();
              }}
            />
          )}

          {activeNav === 'risks' && (
            <RiskIntelligenceView
              contracts={contracts}
              onVerifyFinding={handleVerifyFinding}
              onJumpToContract={handleSelectContract}
            />
          )}

          {activeNav === 'clauses' && <ClauseLibraryView contracts={contracts} />}

          {activeNav === 'reports' && (
            <ReportsView contracts={contracts} comparisons={comparisons} />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
