/**
 * Centralized API endpoint configuration.
 *
 * To keep all browser traffic same-origin (and avoid CORS issues — the Event
 * Extraction and LangGraph backends ship without CORS middleware), every
 * backend is reached through a Next.js proxy route under /api/*.
 *
 * Configure the real upstream targets via SERVER-SIDE env vars (.env.local):
 *   PLANNER_TARGET_URL  (default http://localhost:8000)
 *   RAG_TARGET_URL      (default http://localhost:5000)
 *   ODR_TARGET_URL      (default http://127.0.0.1:2024)
 *   EVENTS_TARGET_URL   (default http://localhost:8001)
 */

export const apiConfig = {
  // Browser-facing proxy bases (same-origin)
  plannerBaseUrl: "/api/planner-proxy",
  langgraphBaseUrl: "/api/odr-proxy",
  ragProxyUrl: "/api/rag-proxy",
  eventsBaseUrl: "/api/events-proxy",

  // Server-side upstream targets (used by the proxy route handlers)
  plannerTargetUrl: process.env.PLANNER_TARGET_URL || "http://localhost:8000",
  ragTargetUrl: process.env.RAG_TARGET_URL || "http://localhost:5000",
  odrTargetUrl: process.env.ODR_TARGET_URL || "http://127.0.0.1:2024",
  eventsTargetUrl: process.env.EVENTS_TARGET_URL || "http://localhost:8001",
  judgeTargetUrl: process.env.JUDGE_TARGET_URL || "http://localhost:5000",

  // Enable mock responses for offline UI development
  useMocks: process.env.NEXT_PUBLIC_USE_MOCKS === "true" || process.env.USE_MOCKS === "true",

  searchAssistantId: "Deep Researcher",
};

export const appConfig = {
  name: "FYP Investigation Platform",
  version: "1.0.0",
};
