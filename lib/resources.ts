/**
 * Shared catalog of search resources. Used by the resource selector UI and the
 * planner client (which sends descriptive resource metadata so the planner can
 * tailor tasks to each backend's capabilities).
 */

import { SearchType } from "./types";

export interface ResourceOption {
  id: string;
  name: string;
  description: string;
  type: SearchType;
}

export const RESOURCE_CATALOG: ResourceOption[] = [
  {
    id: "open_web_research",
    name: "Open Web Deep Research",
    description:
      "a multi-stage autonomous research agent that transforms a natural language question into a comprehensive, fully-cited report. Automatically breaks questions into sub-topics and dispatches up to 5 parallel researcher agents. Each researcher iteratively searches the web, reflects on findings, and calls tools (Tavily, DuckDuckGo, Google CSE, ArXiv, BrightData). Synthesizes a final markdown report with inline citations. Best used for: deep factual research, literature surveys, competitive analysis, technical overviews, and synthesis across multiple web sources. Latency: 1–10 minutes. NOT suitable for real-time queries or private/internal data access.",
    type: "open-web",
  },
  {
    id: "internal_knowledge_base",
    name: "Internal Knowledge Base (RAG)",
    description:
      "Semantic retrieval over ingested case documents and evidence (ChromaDB). Capabilities: internal reports, prior case files, uploaded evidence. Limited to documents already ingested.",
    type: "knowledge-base",
  },
];

export function resourceById(id: string): ResourceOption | undefined {
  return RESOURCE_CATALOG.find((r) => r.id === id);
}

/** Build the descriptive resource strings the planner backend expects. */
export function describeResources(ids: string[]): string[] {
  return ids.map((id) => {
    const res = resourceById(id);
    return res ? `${res.name} — ${res.description}` : id;
  });
}
