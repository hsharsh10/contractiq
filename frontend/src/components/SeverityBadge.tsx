import React from 'react';
import type { ChecklistStatus, EvidenceConfidence, RiskSeverity } from '../types/contract';

const SEVERITY_STYLES: Record<RiskSeverity, string> = {
  Critical: 'bg-red-50 text-red-700 border-red-200 ring-1 ring-red-600/15',
  High: 'bg-orange-50 text-orange-700 border-orange-200 ring-1 ring-orange-600/15',
  Medium: 'bg-amber-50 text-amber-700 border-amber-200 ring-1 ring-amber-600/15',
  Low: 'bg-blue-50 text-blue-700 border-blue-200 ring-1 ring-blue-600/15',
};

const CONFIDENCE_STYLES: Record<EvidenceConfidence, string> = {
  High: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Medium: 'bg-sky-50 text-sky-700 border-sky-200',
  Low: 'bg-rose-50 text-rose-700 border-rose-200',
};

const CHECKLIST_STYLES: Record<ChecklistStatus, string> = {
  Present: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Missing: 'bg-red-50 text-red-700 border-red-200',
  Incomplete: 'bg-amber-50 text-amber-700 border-amber-200',
  Ambiguous: 'bg-violet-50 text-violet-700 border-violet-200',
};

export const SeverityBadge: React.FC<{ severity: RiskSeverity }> = ({ severity }) => (
  <span
    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${SEVERITY_STYLES[severity]}`}
  >
    {severity}
  </span>
);

export const ConfidenceBadge: React.FC<{ confidence: EvidenceConfidence }> = ({ confidence }) => (
  <span
    className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${CONFIDENCE_STYLES[confidence]}`}
  >
    {confidence} Confidence
  </span>
);

export const ChecklistBadge: React.FC<{ status: ChecklistStatus }> = ({ status }) => (
  <span
    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${CHECKLIST_STYLES[status]}`}
  >
    {status}
  </span>
);
