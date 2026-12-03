from threading import Lock
from typing import Optional

from app.models.schemas import ContractAnalysisResponse, ContractComparisonResponse


class SessionStore:
    """Ephemeral in-memory store for the active session only (no database or disk persistence)."""

    def __init__(self) -> None:
        self._lock = Lock()
        self._contracts: dict[str, ContractAnalysisResponse] = {}
        self._comparisons: dict[str, ContractComparisonResponse] = {}

    def save_contract(self, analysis: ContractAnalysisResponse) -> None:
        with self._lock:
            self._contracts[analysis.contract_id] = analysis

    def get_contract(self, contract_id: str) -> Optional[ContractAnalysisResponse]:
        with self._lock:
            return self._contracts.get(contract_id)

    def list_contracts(self) -> list[ContractAnalysisResponse]:
        with self._lock:
            return list(reversed(list(self._contracts.values())))

    def update_finding_verification(
        self, contract_id: str, finding_id: str, verified: bool
    ) -> Optional[ContractAnalysisResponse]:
        with self._lock:
            contract = self._contracts.get(contract_id)
            if not contract:
                return None
            for finding in contract.risk_findings:
                if finding.id == finding_id:
                    finding.user_verified = verified
                    if verified:
                        finding.requires_manual_review = False
                    break
            return contract

    def delete_contract(self, contract_id: str) -> bool:
        with self._lock:
            return self._contracts.pop(contract_id, None) is not None

    def save_comparison(self, comparison: ContractComparisonResponse) -> None:
        with self._lock:
            self._comparisons[comparison.comparison_id] = comparison

    def get_comparison(self, comparison_id: str) -> Optional[ContractComparisonResponse]:
        with self._lock:
            return self._comparisons.get(comparison_id)

    def list_comparisons(self) -> list[ContractComparisonResponse]:
        with self._lock:
            return list(reversed(list(self._comparisons.values())))


session_store = SessionStore()
