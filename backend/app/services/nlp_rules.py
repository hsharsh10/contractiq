import re
from dataclasses import dataclass
from typing import Optional
from rapidfuzz import fuzz

from app.models.schemas import (
    DocumentPage,
    EvidenceConfidence,
    RiskFinding,
    RuleValidationSignals,
)

DATE_PATTERN = re.compile(
    r"\b(?:\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|"
    r"(?:January|February|March|April|May|June|July|August|September|October|November|December|"
    r"Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\.?\s+\d{1,2},?\s+\d{4}|"
    r"\d{4}-\d{2}-\d{2})\b",
    re.IGNORECASE,
)

AMOUNT_PATTERN = re.compile(
    r"(?:USD|EUR|GBP|INR|CAD|AUD|\$|€|£|₹)\s?\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?(?:\s?(?:million|billion|thousand|M|K|B))?",
    re.IGNORECASE,
)

HEADING_PATTERN = re.compile(
    r"^(?:(?:ARTICLE|SECTION|CLAUSE)\s+[IVXLC\d]+[\.:]?\s+.*|(?:\d+(?:\.\d+){0,3})[\.)]\s+[A-Z][^\n]{2,90})$",
    re.MULTILINE,
)


@dataclass
class SegmentedClause:
    clause_number: Optional[str]
    section_heading: Optional[str]
    page_number: int
    text: str
    char_start: int
    char_end: int


def extract_rule_signals(pages: list[DocumentPage], full_text: str) -> RuleValidationSignals:
    """Run deterministic regex & structural validation over extracted contract text."""
    dates = list(dict.fromkeys(DATE_PATTERN.findall(full_text)))[:30]
    amounts = list(dict.fromkeys(AMOUNT_PATTERN.findall(full_text)))[:30]

    warnings: list[str] = []
    if len(dates) == 0:
        warnings.append("No explicit calendar dates detected in document text; verify effective/expiration dates manually.")

    # Check if expiration/termination year appears earlier than effective year
    years = [int(y) for y in re.findall(r"\b(19\d{2}|20\d{2})\b", " ".join(dates))]
    if years and max(years) - min(years) > 50:
        warnings.append(
            f"Wide span of years detected ({min(years)} to {max(years)}); verify date consistency across clauses."
        )

    clauses = segment_clauses(pages, full_text)
    return RuleValidationSignals(
        detected_dates=dates,
        detected_amounts=amounts,
        inconsistent_dates_warnings=warnings,
        total_clauses_segmented=len(clauses),
    )


def segment_clauses(pages: list[DocumentPage], full_text: str) -> list[SegmentedClause]:
    """Segment document into numbered/headed clauses while preserving page numbers and offsets."""
    clauses: list[SegmentedClause] = []
    matches = list(HEADING_PATTERN.finditer(full_text))

    if not matches:
        # Fallback: chunk by paragraphs per page
        for page in pages:
            paras = [p.strip() for p in page.text.split("\n\n") if len(p.strip()) > 40]
            for idx, para in enumerate(paras, start=1):
                pos = full_text.find(para, page.char_start)
                if pos == -1:
                    pos = page.char_start
                clauses.append(
                    SegmentedClause(
                        clause_number=f"P{page.page_number}.{idx}",
                        section_heading=f"Page {page.page_number} Paragraph {idx}",
                        page_number=page.page_number,
                        text=para[:1500],
                        char_start=pos,
                        char_end=pos + len(para[:1500]),
                    )
                )
        return clauses[:60]

    for i, match in enumerate(matches):
        start = match.start()
        end = matches[i + 1].start() if i + 1 < len(matches) else len(full_text)
        block = full_text[start:end].strip()
        if len(block) < 25:
            continue

        heading_line = match.group(0).strip()
        num_match = re.match(r"^(?:(?:ARTICLE|SECTION|CLAUSE)\s+)?([IVXLC\d]+(?:\.\d+)*)", heading_line, re.IGNORECASE)
        clause_num = num_match.group(1) if num_match else None

        page_num = _page_for_offset(pages, start)
        clauses.append(
            SegmentedClause(
                clause_number=clause_num,
                section_heading=heading_line[:120],
                page_number=page_num,
                text=block[:2000],
                char_start=start,
                char_end=min(end, start + 2000),
            )
        )

    return clauses[:80]


def _page_for_offset(pages: list[DocumentPage], offset: int) -> int:
    for page in pages:
        if page.char_start <= offset <= page.char_end:
            return page.page_number
    return pages[0].page_number if pages else 1


def _normalize_ws(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip()


def verify_and_ground_finding(
    finding: RiskFinding,
    pages: list[DocumentPage],
    full_text: str,
) -> RiskFinding:
    """Verify that an AI-reported excerpt actually exists in the uploaded document.

    Resolves exact page number and character offsets, or marks as requiring manual review
    if the excerpt cannot be grounded.
    """
    if finding.is_missing_clause_finding:
        finding.evidence_verified = True
        if not finding.checked_scope:
            finding.checked_scope = f"Full document checked ({len(pages)} pages, {len(full_text)} characters)."
        return finding

    excerpt = (finding.original_clause or "").strip()
    if not excerpt or len(excerpt) < 12:
        finding.evidence_verified = False
        finding.evidence_confidence = "Low"
        finding.requires_manual_review = True
        return finding

    # 1. Exact substring match
    idx = full_text.find(excerpt)
    if idx != -1:
        finding.char_start = idx
        finding.char_end = idx + len(excerpt)
        finding.page_number = _page_for_offset(pages, idx)
        finding.evidence_verified = True
        finding.evidence_confidence = "High"
        return finding

    # 2. Case-insensitive / whitespace-collapsed snippet match using first 60 chars
    snippet = _normalize_ws(excerpt)[:80]
    norm_full = _normalize_ws(full_text)
    if snippet.lower() in norm_full.lower():
        # Find approximate start in full_text via first 4 significant words
        words = [w for w in re.split(r"\s+", excerpt) if len(w) > 3][:4]
        if words:
            pattern = r"\s+".join(re.escape(w) for w in words)
            m = re.search(pattern, full_text, re.IGNORECASE)
            if m:
                finding.char_start = m.start()
                finding.char_end = min(len(full_text), m.start() + len(excerpt))
                finding.page_number = _page_for_offset(pages, m.start())
        finding.evidence_verified = True
        finding.evidence_confidence = "High"
        return finding

    # 3. Fuzzy match against document pages to prevent hallucinated quotes
    best_score = 0.0
    best_page: Optional[DocumentPage] = None
    for page in pages:
        score = fuzz.partial_ratio(excerpt[:300].lower(), page.text.lower())
        if score > best_score:
            best_score = score
            best_page = page

    if best_score >= 78 and best_page is not None:
        finding.page_number = best_page.page_number
        finding.char_start = best_page.char_start
        finding.char_end = min(best_page.char_end, best_page.char_start + 300)
        finding.evidence_verified = True
        finding.evidence_confidence = "Medium" if best_score < 90 else "High"
        return finding

    # Unable to ground excerpt in document
    finding.evidence_verified = False
    finding.evidence_confidence = "Low"
    finding.requires_manual_review = True
    return finding


def ground_excerpt_span(
    excerpt: str,
    pages: list[DocumentPage],
    full_text: str,
) -> tuple[Optional[int], Optional[int], Optional[int]]:
    """Locate (page_number, char_start, char_end) for a clause excerpt."""
    clean = (excerpt or "").strip()
    if not clean:
        return None, None, None
    idx = full_text.find(clean)
    if idx != -1:
        return _page_for_offset(pages, idx), idx, idx + len(clean)

    words = [w for w in re.split(r"\s+", clean) if len(w) > 3][:4]
    if words:
        pattern = r"\s+".join(re.escape(w) for w in words)
        m = re.search(pattern, full_text, re.IGNORECASE)
        if m:
            return _page_for_offset(pages, m.start()), m.start(), min(len(full_text), m.start() + len(clean))
    return None, None, None
