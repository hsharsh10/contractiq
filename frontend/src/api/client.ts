import type {
  ClauseAnalysis,
  ContractAnalysisResponse,
  ContractComparisonResponse,
  DashboardSummary,
  HealthStatus,
} from '../types/contract';

const API_ORIGIN = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, '') ?? '';
const API_BASE = `${API_ORIGIN}/api`;

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.detail) {
        detail = typeof data.detail === 'string' ? data.detail : JSON.stringify(data.detail);
      }
    } catch {
      // keep default detail
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

export const api = {
  async getHealth(): Promise<HealthStatus> {
    const res = await fetch(`${API_BASE}/health`);
    return handleResponse<HealthStatus>(res);
  },

  async getDashboardSummary(): Promise<DashboardSummary> {
    const res = await fetch(`${API_BASE}/dashboard/summary`);
    return handleResponse<DashboardSummary>(res);
  },

  async listContracts(): Promise<ContractAnalysisResponse[]> {
    const res = await fetch(`${API_BASE}/contracts`);
    return handleResponse<ContractAnalysisResponse[]>(res);
  },

  async analyzeContract(file: File, checklist?: string[]): Promise<ContractAnalysisResponse> {
    const form = new FormData();
    form.append('file', file);
    if (checklist && checklist.length > 0) {
      form.append('checklist_json', JSON.stringify(checklist));
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 150000);
    try {
      const res = await fetch(`${API_BASE}/contracts/analyze`, {
        method: 'POST',
        body: form,
        signal: controller.signal,
      });
      return await handleResponse<ContractAnalysisResponse>(res);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw new Error(
          'Analysis timed out after 150 seconds. If the document is a large scanned PDF or Render was waking up, please retry.'
        );
      }
      throw err;
    } finally {
      window.clearTimeout(timer);
    }
  },

  async verifyFinding(
    contractId: string,
    findingId: string,
    verified: boolean
  ): Promise<ContractAnalysisResponse> {
    const res = await fetch(`${API_BASE}/contracts/${contractId}/findings/${findingId}/verify`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ verified }),
    });
    return handleResponse<ContractAnalysisResponse>(res);
  },

  async searchClauses(params: {
    query: string;
    contract_id?: string;
    category?: string;
    risk_level?: string;
  }): Promise<
    {
      contract_id: string;
      filename: string;
      clause: ClauseAnalysis;
      similarity_score?: number;
    }[]
  > {
    const res = await fetch(`${API_BASE}/contracts/clauses/search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    return handleResponse(res);
  },

  async compareContracts(params: {
    contractAId?: string;
    contractBId?: string;
    fileA?: File;
    fileB?: File;
  }): Promise<ContractComparisonResponse> {
    const form = new FormData();
    if (params.contractAId) form.append('contract_a_id', params.contractAId);
    if (params.contractBId) form.append('contract_b_id', params.contractBId);
    if (params.fileA) form.append('file_a', params.fileA);
    if (params.fileB) form.append('file_b', params.fileB);

    const res = await fetch(`${API_BASE}/compare`, {
      method: 'POST',
      body: form,
    });
    return handleResponse<ContractComparisonResponse>(res);
  },

  async listComparisons(): Promise<ContractComparisonResponse[]> {
    const res = await fetch(`${API_BASE}/compare`);
    return handleResponse<ContractComparisonResponse[]>(res);
  },

  getContractPdfUrl(contractId: string): string {
    return `${API_BASE}/reports/contracts/${contractId}/pdf`;
  },

  getContractCsvUrl(contractId: string): string {
    return `${API_BASE}/reports/contracts/${contractId}/csv`;
  },

  getComparisonPdfUrl(comparisonId: string): string {
    return `${API_BASE}/reports/comparisons/${comparisonId}/pdf`;
  },
};
