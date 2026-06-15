import { NextRequest, NextResponse } from "next/server";
import { apiConfig } from "@/lib/config";
import { mocks } from "@/lib/mocks";

/**
 * Server-side proxy for the Forensic Event Extraction FastAPI backend.
 * The backend ships without CORS middleware, so we forward all browser
 * traffic (JSON, multipart uploads, and binary artifact/mindmap downloads)
 * through this same-origin route.
 *
 * Target is configured via EVENTS_TARGET_URL (defaults to http://localhost:8001).
 */

const TARGET = apiConfig.eventsTargetUrl;

async function forward(req: NextRequest, segments: string[]) {
  const path = segments.join("/");

  if (apiConfig.useMocks) {
    if (path === "jobs" && req.method === "POST") {
      return NextResponse.json(mocks.events.createJob);
    }
    if (path.startsWith("jobs/") && req.method === "GET") {
      return NextResponse.json(mocks.events.getJob);
    }
    return NextResponse.json({ message: "Mock response from events proxy" });
  }

  const search = req.nextUrl.search || "";
  const target = `${TARGET}/${path}${search}`;

  const headers = new Headers();
  const contentType = req.headers.get("content-type");
  if (contentType) headers.set("content-type", contentType);
  const accept = req.headers.get("accept");
  if (accept) headers.set("accept", accept);

  const init: RequestInit & { duplex?: "half" } = {
    method: req.method,
    headers,
  };

  if (req.method !== "GET" && req.method !== "HEAD") {
    // Forward the raw body bytes; works for both JSON and multipart uploads.
    init.body = await req.arrayBuffer();
  }

  try {
    const res = await fetch(target, init);
    const buffer = await res.arrayBuffer();
    const respHeaders = new Headers();
    const ct = res.headers.get("content-type");
    if (ct) respHeaders.set("content-type", ct);
    const cd = res.headers.get("content-disposition");
    if (cd) respHeaders.set("content-disposition", cd);
    return new NextResponse(buffer, {
      status: res.status,
      headers: respHeaders,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Event Extraction backend unreachable",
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

export async function PUT(
  req: NextRequest,
  { params }: { params: { path: string[] } }
) {
  return forward(req, params.path ?? []);
}
