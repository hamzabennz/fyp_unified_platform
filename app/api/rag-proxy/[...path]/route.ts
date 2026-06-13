import { NextRequest, NextResponse } from "next/server";
import { apiConfig } from "@/lib/config";

/**
 * Server-side proxy for the RAG Flask service to bypass browser CORS.
 * Forwards POST/GET requests under /api/rag-proxy/* to the real RAG backend.
 */

async function forward(req: NextRequest, path: string) {
  const target = `${apiConfig.ragTargetUrl}/${path}`;
  const init: RequestInit = {
    method: req.method,
    headers: { "Content-Type": "application/json" },
  };
  if (req.method !== "GET" && req.method !== "HEAD") {
    init.body = await req.text();
  }
  try {
    const res = await fetch(target, init);
    const text = await res.text();
    return new NextResponse(text, {
      status: res.status,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: "RAG backend unreachable",
        detail: error instanceof Error ? error.message : String(error),
      },
      { status: 502 }
    );
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: { path: string[] } }
) {
  return forward(req, (params.path ?? []).join("/"));
}

export async function GET(
  req: NextRequest,
  { params }: { params: { path: string[] } }
) {
  return forward(req, (params.path ?? []).join("/"));
}
