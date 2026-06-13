/**
 * Event Extraction service client.
 * Talks to the fyp_event_extraction FastAPI backend (default :8001).
 */

import { apiConfig } from "@/lib/config";
import { JobRecord } from "@/lib/types";

const base = apiConfig.eventsBaseUrl;

export async function createJob(files: File[]): Promise<{ job_id: string; status: string }> {
  const form = new FormData();
  for (const file of files) {
    form.append("files", file);
  }
  const res = await fetch(`${base}/jobs`, { method: "POST", body: form });
  if (!res.ok) {
    throw new Error(`Event job error ${res.status}: ${await res.text()}`);
  }
  return res.json();
}

export async function getJob(jobId: string): Promise<JobRecord> {
  const res = await fetch(`${base}/jobs/${jobId}`, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Get job error ${res.status}: ${await res.text()}`);
  }
  return res.json();
}

export async function submitReview(
  jobId: string,
  selectedIds: number[]
): Promise<void> {
  const res = await fetch(`${base}/jobs/${jobId}/review-events`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ selected_ids: selectedIds }),
  });
  if (!res.ok) {
    throw new Error(`Submit review error ${res.status}: ${await res.text()}`);
  }
}

export async function cancelJob(jobId: string): Promise<void> {
  await fetch(`${base}/jobs/${jobId}/cancel`, { method: "POST" });
}

/**
 * Download URL for a job artifact. The backend serves artifacts at
 * /jobs/{id}/artifacts/{path} where `path` is the artifact's relative path.
 */
export function artifactUrl(jobId: string, artifactPath: string): string {
  return `${base}/jobs/${jobId}/artifacts/${artifactPath}`;
}

/** Dedicated, always-correct route for the interactive mindmap HTML. */
export function mindmapUrl(jobId: string): string {
  return `${base}/jobs/${jobId}/mindmap`;
}

export function logsUrl(jobId: string): string {
  return `${base}/jobs/${jobId}/logs`;
}

export async function fetchLogs(jobId: string): Promise<string> {
  try {
    const res = await fetch(`${base}/jobs/${jobId}/logs`, { cache: "no-store" });
    if (!res.ok) return "";
    return res.text();
  } catch {
    return "";
  }
}
