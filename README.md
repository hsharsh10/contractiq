# Contract IQ — AI-Powered Contract Intelligence Platform

**Understand Contracts. Identify Risks. Make Smarter Decisions.**

Contract IQ is an enterprise-grade LegalTech SaaS platform for automated contract ingestion, evidence-backed risk detection, side-by-side document intelligence, clause-level redlining, contract comparison, and executive PDF/CSV reporting.

---

## Architecture Overview

- **Backend (`backend/`)**: Modular Python FastAPI architecture:
  - `app/services/document_processor.py`: Validates and extracts text from **PDF** (PyMuPDF + OCR fallback via Tesseract or Gemini Vision for scanned pages), **DOCX** (`python-docx`), and **TXT** while preserving exact page numbers and character offsets. Temporary files are cleaned up immediately.
  - `app/services/nlp_rules.py`: Deterministic regex/structural extraction for dates, monetary amounts, clause segmentation, and **Evidence Verification** (verifies AI-extracted excerpts against the source document and flags ungrounded claims for manual review).
  - `app/services/ai_analyzer.py`: Configurable AI provider (`gemini` using `google-genai` >= 3.2.0 / `gemini-4-hydrogen`, or `openai_compatible`) with strict anti-prompt-injection framing (`<UNTRUSTED_CONTRACT_DOCUMENT>`), Pydantic structured JSON validation, and zero fake-analysis fallback.
  - `app/services/embeddings.py`: Semantic clause retrieval using `gemini-embedding-001` with deterministic lexical similarity fallback.
  - `app/services/comparator.py`: Side-by-side Contract Comparison engine for added/removed/modified clauses, payment terms, liability, termination, obligations, and risk delta.
  - `app/services/report_generator.py`: Enterprise PDF (`reportlab`) and structured CSV report generation.
  - `app/services/session_store.py`: Ephemeral active-session memory store (no persistent database or cloud document storage).

- **Frontend (`frontend/`)**: React + TypeScript + Tailwind CSS + Recharts:
  - **Overview**: Session KPI cards, Risk Distribution chart, Contract Categories chart, Frequent Risks, and Recent Activity.
  - **Analyse Contract**: Drag-and-drop upload, configurable Business Review Checklist, and tabbed Results Interface featuring **Side-by-Side Interactive Document Intelligence** (click any risk finding to scroll to and highlight the exact source clause).
  - **Contract Comparison**: Compare two contracts with visual clause diffs and risk score delta.
  - **Risk Intelligence**: Cross-session risk register with severity filtering and human verification controls.
  - **Clause Library**: Semantic search across extracted clauses with side-by-side original vs AI-suggested revisions.
  - **Reports**: One-click PDF and CSV exports.

---

## Setup & Running Locally

### 1. Configure Backend

```bash
cd backend
cp .env.example .env
# Edit .env and set GEMINI_API_KEY (or AI_PROVIDER=openai_compatible + OPENAI_API_KEY)
```

Create/activate the virtual environment and start FastAPI:

```bash
cd backend
.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
```

### 2. Start Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

### 3. Run Tests

```bash
cd backend
.venv\Scripts\python.exe -m pytest -v
```
