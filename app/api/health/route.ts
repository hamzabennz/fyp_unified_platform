import { NextResponse } from "next/server";
import { apiConfig } from "@/lib/config";

/**
 * Aggregated health check for all backend services.
 * Pings each upstream from the server (no CORS concerns) and reports status,
 * so the UI can show which services are live before a demo.
 */

interface ServiceProbe {
  key: string;
  label: string;
  url: string;
}

async function probe(p: ServiceProbe) {
  if (apiConfig.useMocks) {
    return { ...p, online: true, status: 200, mock: true };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2500);
  try {
    const res = await fetch(p.url, { signal: controller.signal });
    clearTimeout(timeout);
    return { ...p, online: res.ok || res.status < 500, status: res.status };
  } catch (error) {
    clearTimeout(timeout);
    return {
      key: p.key,
      label: p.label,
      url: p.url,
      online: false,
      status: 0,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

export async function GET() {
  const services: ServiceProbe[] = [
    {
      key: "planner",
      label: "Planner",
      url: `${apiConfig.plannerTargetUrl}/sessions`,
    },
    {
      key: "rag",
      label: "RAG Knowledge Base",
      url: `${apiConfig.ragTargetUrl}/health`,
    },
    {
      key: "odr",
      label: "Open Deep Research",
      url: `${apiConfig.odrTargetUrl}/ok`,
    },
    {
      key: "events",
      label: "Event Extraction",
      url: `${apiConfig.eventsTargetUrl}/health`,
    },
  ];

  const results = await Promise.all(services.map(probe));
  return NextResponse.json({ services: results });
}
