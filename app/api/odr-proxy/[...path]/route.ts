import { NextRequest, NextResponse } from "next/server";
import { apiConfig } from "@/lib/config";

/**
 * Server-side proxy for the Open Deep Research LangGraph server.
 * Keeps browser traffic same-origin and avoids any CORS issues.
 *
 * Target is configured via ODR_TARGET_URL (defaults to http://127.0.0.1:2024).
 * Note: deep research runs can take a while; this route awaits the full result.
 */

const TARGET = apiConfig.odrTargetUrl;

// Allow long-running research calls (seconds). Local dev only.
export const maxDuration = 600;

async function forward(req: NextRequest, segments: string[]) {
  const path = segments.join("/");
  const search = req.nextUrl.search || "";
  const target = `${TARGET}/${path}${search}`;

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
        error: "Open Deep Research backend unreachable",
        detail: error instanceof Error ? error.message : String(error),
        target,
      },
      { status: 502 }
    );
  }
}

export async function GET(
  req: NextRequest,
  { params }: { params: { path: string[] } }
) {
  return forward(req, params.path ?? []);
}

export async function POST(
  req: NextRequest,
  { params }: { params: { path: string[] } }
) {
  return forward(req, params.path ?? []);
}
