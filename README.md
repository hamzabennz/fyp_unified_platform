# FYP Investigation Platform — Unified Orchestrator

A single **Next.js 14** application that orchestrates the full Final Year Project
pipeline into **Case Dossier** workspaces. Each dossier runs the two phases in
order:

1. **Phase 1 — Plan & Search** → Planner Component + RAG + Open Deep Research
2. **Phase 2 — Evidence Analysis** → Forensic Event Extraction (graph + LLooM + mindmap)

This frontend talks to the four existing FYP backends over HTTP. It does **not**
replace them — it coordinates them and tracks investigation state per case.

---

## Architecture

```
┌─────────────────── Next.js App (:3000) ───────────────────┐
│  Case Dossier Workspace                                    │
│                                                            │
│  Phase 1 ─────────────────────────────────────────────┐   │
│   CaseInput → TaskApproval → SearchResults            │   │
│        │            │              ▲                   │   │
│        ▼            ▼              │                   │   │
│   Planner :8000   ODR :2024 / RAG (via /api/rag-proxy)│   │
│                                                        │   │
│  Phase 2 ─────────────────────────────────────────────┤   │
│   EvidenceUpload → ExtractionProgress → EventReview   │   │
│        │                  ▲                 │          │   │
│        ▼                  │ (poll 2.5s)     ▼          │   │
│   Event Extraction :8001 ─┴───────── AnalysisResults  │   │
└────────────────────────────────────────────────────────────┘
```

### Backend services (run separately)

| Service | Repo | Default Port | Start command |
|---|---|---|---|
| Planner | `Planner_Component` | **8000** | `uv run api.py` |
| RAG | `fyp_rag` | **5000** | `python app.py --port 5000` |
| Open Deep Research | `open_deep_research` | **2024** | `uvx --from "langgraph-cli[inmem]" --with-editable . --python 3.11 langgraph dev --allow-blocking --port 2024` |
| Event Extraction | `fyp_event_extraction` | **8001** | `uvicorn backend_service.app.main:app --port 8001` |

> ⚠️ The Planner and Event Extraction backends both default to port **8000**.
> Run Event Extraction on **8001** (as above) to avoid the clash. The frontend
> already expects `:8001` for events.

Each backend keeps its **own `.env`** (API keys, model providers, Neo4j, etc.)
exactly as-is — this app never touches those credentials. It only needs the
service URLs.

### Same-origin proxy layer (no CORS headaches)

The Event Extraction and LangGraph backends don't ship CORS middleware, so the
browser never talks to them directly. Instead, every backend is reached through
a Next.js proxy route under `/api/*`:

| Proxy route | Forwards to | Handles |
|---|---|---|
| `/api/planner-proxy/*` | `PLANNER_TARGET_URL` | JSON |
| `/api/rag-proxy/*` | `RAG_TARGET_URL` | JSON |
| `/api/odr-proxy/*` | `ODR_TARGET_URL` | JSON (long-running) |
| `/api/events-proxy/*` | `EVENTS_TARGET_URL` | JSON · multipart uploads · binary (mindmap/CSV/JSON downloads) |
| `/api/health` | all four | aggregated liveness for the status bar |

---

## Getting Started

### 1. Install

```bash
npm install
```

### 2. Configure endpoints (optional)

```bash
cp .env.local.example .env.local
# edit ports/URLs if your backends run elsewhere
```

### 3. Run the frontend

```bash
npm run dev
```

Open <http://localhost:3000>.

### 4. Start the backends

Bring up whichever backends you need for the demo (see table above). The UI
degrades gracefully and shows a clear error if a backend is unreachable.

**Or start them all at once** (adjust repo paths inside the script if needed):

```bash
./scripts/start-backends.sh
```

The dashboard shows a live **service status bar** (green/red dots) so you can
confirm everything is up before the demo.

---

## Usage Flow

1. **Create a Case Dossier** from the dashboard.
2. **Phase 1 → Case Briefing**: enter the case summary, investigation goal, and
   pick search resources (Open Web / Knowledge Base).
3. **Generate Investigation Plan**: the Planner returns resource-aware OSINT
   tasks grouped by category.
4. **Review Tasks**: approve, edit, delete, or add tasks; toggle each between
   **Web** (ODR) and **KB** (RAG).
5. **Execute Searches**: results render as expandable Markdown / RAG chunks.
6. **Proceed to Phase 2**: unlock evidence analysis.
7. **Upload `.txt` evidence** → start extraction. Progress polls live.
8. **Human Review Gate**: approve which extracted events continue.
9. **Analysis completes**: knowledge graph, LLooM scoring, contradiction
   detection, findings synthesis, and an **interactive mindmap** to open/download.

State for every case is persisted in `localStorage` (key `fyp_case_dossiers`),
so you can close the tab and resume later — including reconnecting to an
in-flight extraction job.

---

## Project Structure

```
app/
  page.tsx                 # Dashboard — list/create/delete dossiers
  case/[id]/page.tsx       # Case workspace — orchestrates both phases
  api/rag-proxy/[...path]/  # CORS proxy → fyp_rag Flask service
  layout.tsx, globals.css
components/
  phase1/  case-input · task-approval · search-results
  phase2/  evidence-upload · extraction-progress · event-review · analysis-results
  ui/      button · card · badge · input · progress · markdown
  workflow-stepper · top-nav · resource-selector · theme-provider
lib/
  types.ts                 # CaseDossier + all domain types
  case-store.ts            # localStorage persistence
  config.ts                # endpoint configuration
  services/  planner · rag · odr · events · executor
```

---

## Notes for the Defense Demo

- **Order is enforced**: Phase 2 stays locked until Phase 1 search completes.
- **Resilient polling**: extraction jobs survive page reloads.
- **No backend coupling**: this app is purely an orchestration layer — each
  component repo remains independently runnable and gradable.
- **Mock-friendly**: point the `.env.local` URLs at stubbed servers if you want
  to demo the UI without the full stack.
