from collections import Counter
from fastapi import APIRouter

from app.services.session_store import session_store

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/summary")
def get_dashboard_summary():
    """Return real-time session analytics computed strictly from analyzed contracts."""
    contracts = session_store.list_contracts()
    severity_counts = {"Critical": 0, "High": 0, "Medium": 0, "Low": 0}
    category_counts: Counter[str] = Counter()
    risk_title_counts: Counter[str] = Counter()
    recent_activity = []

    for c in contracts:
        category_counts[c.key_information.contract_category or "Uncategorized"] += 1
        c_sev = {"Critical": 0, "High": 0, "Medium": 0, "Low": 0}
        for f in c.risk_findings:
            if f.severity in severity_counts:
                severity_counts[f.severity] += 1
                c_sev[f.severity] += 1
            risk_title_counts[f.risk_title] += 1

        recent_activity.append(
            {
                "contract_id": c.contract_id,
                "filename": c.metadata.filename,
                "contract_type": c.key_information.contract_type,
                "contract_category": c.key_information.contract_category,
                "page_count": c.metadata.page_count,
                "overall_score": c.overall_risk.overall_score,
                "risk_tier": c.overall_risk.risk_tier,
                "findings_count": len(c.risk_findings),
                "severity_breakdown": c_sev,
                "analyzed_at": c.analyzed_at.isoformat(),
            }
        )

    return {
        "total_contracts": len(contracts),
        "severity_counts": severity_counts,
        "risk_distribution": [
            {"name": k, "value": v} for k, v in severity_counts.items()
        ],
        "contract_categories": [
            {"category": k, "count": v} for k, v in category_counts.most_common(8)
        ],
        "most_frequent_risks": [
            {"title": k, "count": v} for k, v in risk_title_counts.most_common(8)
        ],
        "recent_activity": recent_activity,
    }
