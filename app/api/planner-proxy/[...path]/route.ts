import { NextRequest, NextResponse } from "next/server";
import { apiConfig } from "@/lib/config";

/**
 * Server-side proxy for the Planner Component FastAPI backend.
 * The planner already enables permissive CORS, but routing through here keeps
 * all backend wiring consistent and configurable via PLANNER_TARGET_URL.
 */

async function forward(req: NextRequest, segments: string[]) {
  const path = segments.join("/");
  const search = req.nextUrl.search || "";
  const target = `${apiConfig.plannerTargetUrl}/${path}${search}`;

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
        error: "Planner backend unreachable",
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

export async function DELETE(
  req: NextRequest,
  { params }: { params: { path: string[] } }
) {
  return forward(req, params.path ?? []);
}
