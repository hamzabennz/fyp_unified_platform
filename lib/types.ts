/**
 * Core type definitions for the unified FYP Investigation Platform.
 * A "Case Dossier" is a self-contained workspace that orchestrates the full
 * pipeline: Phase 1 (Planner + Search) and Phase 2 (Forensic Event Extraction).
 */

// ─── Phase 1: Planner ────────────────────────────────────────────────────────

export type SearchType = "open-web" | "knowledge-base";

export interface PlannerTask {
  id: string;
  /** Original investigative category from the planner (grouping key) */
  category: string;
  /** The natural-language search query */
  text: string;
  /** Which backend should execute this task */
  type: SearchType;
  /** Whether the analyst approved this task for execution */
  approved: boolean;
}

/** Raw response from the Planner backend (/generate-questions) */
export interface ResourceTasksResponse {
  resource_tasks: Record<string, Array<{ id: string; text: string }>>;
}

// ─── Phase 1: Search results ─────────────────────────────────────────────────

export interface RagChunk {
  source: string;
  similarity_score: number;
  chunk_index: number;
  total_chunks: number;
  resource_type: string;
  text: string;
}

export interface TaskResult {
  taskId: string;
  type: SearchType;
  query: string;
  /** Markdown for web; concatenated chunk text for RAG */
  content: string;
  sources?: string[];
  ragChunks?: RagChunk[];
  success: boolean;
  error?: string;
}

// ─── Phase 2: Event Extraction ───────────────────────────────────────────────

export type JobStatus =
  | "queued"
  | "running"
  | "awaiting_review"
  | "completed"
  | "failed"
  | "cancelled";

export type StepState = "pending" | "running" | "completed" | "failed";

export interface StepProgress {
  key: string;
  label: string;
  order: number;
  status: StepState;
}

export interface Artifact {
  name: string;
  path: string;
  exists: boolean;
}

export interface ReviewableEvent {
  id: number;
  type: string;
  justification: string;
  snippet: string;
  confidence_score: string;
  date_time: string;
  location: string;
  parties: string[];
  narrative: string;
  type_specific_fields: Record<string, unknown>;
  source_file: string;
  selected: boolean;
}

export interface JobRecord {
  job_id: string;
  created_at: string;
  updated_at: string;
  status: JobStatus;
  current_step: string;
  step_index: number;
  total_steps: number;
  progress_percent: number;
  message: string;
  cancel_requested: boolean;
  review_required: boolean;
  review_submitted: boolean;
  input_files: string[];
  artifacts: Artifact[];
  steps: StepProgress[];
  review_events: ReviewableEvent[];
  error?: string | null;
}

// ─── Case Dossier ────────────────────────────────────────────────────────────

export type DossierPhase = "planning" | "search" | "evidence" | "complete";

export interface Phase1State {
  caseSummary: string;
  investigationGoal: string;
  selectedResources: string[];
  tasks: PlannerTask[];
  results: TaskResult[];
  tasksGenerated: boolean;
  searchComplete: boolean;
  sessionId?: string;
}

export interface Phase2State {
  jobId?: string;
  uploadedFiles: string[];
  events: ReviewableEvent[];
  reviewSubmitted: boolean;
  status?: JobStatus;
  artifacts: Artifact[];
}

export interface CaseDossier {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  phase: DossierPhase;
  phase1: Phase1State;
  phase2: Phase2State;
}

export const STEP_LABELS: Record<string, string> = {
  validate_input: "Validate Input",
  extract_events: "Extract Events",
  review_events: "Human Review",
  build_csv: "Build CSV",
  build_knowledge_graph: "Knowledge Graph",
  lloom_scoring: "LLooM Scoring",
  synthesize_findings: "Synthesize Findings",
  build_mindmap: "Build Mindmap",
};

export function createEmptyDossier(name: string): CaseDossier {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    name,
    createdAt: now,
    updatedAt: now,
    phase: "planning",
    phase1: {
      caseSummary: "",
      investigationGoal: "",
      selectedResources: [],
      tasks: [],
      results: [],
      tasksGenerated: false,
      searchComplete: false,
    },
    phase2: {
      uploadedFiles: [],
      events: [],
      reviewSubmitted: false,
      artifacts: [],
    },
  };
}
