import { NextRequest, NextResponse } from "next/server";
import { apiConfig } from "@/lib/config";

const TARGET = apiConfig.judgeTargetUrl;

async function forward(req: NextRequest, segments: string[]) {
  const path = segments.join("/");
  const target = `${TARGET}/${path}`;

  try {
    const body = await req.json();
    const res = await fetch(target, {
      method: req.method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    
    if (!res.ok) {
      const err = await res.text();
      return NextResponse.json({ error: err }, { status: res.status });
    }
    
    const data = await res.json();
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      { error: "Judge backend unreachable", detail: String(error) },
      { status: 502 }
    );
  }
}

export async function POST(req: NextRequest, { params }: { params: { path: string[] } }) {
  return forward(req, params.path ?? []);
}
