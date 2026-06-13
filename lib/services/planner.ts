/**
 * Planner service client.
 * Talks to the Planner_Component FastAPI backend (default :8000).
 */

import { apiConfig } from "@/lib/config";
import { PlannerTask, ResourceTasksResponse, SearchType } from "@/lib/types";
import { describeResources, resourceById } from "@/lib/resources";

interface GenerateTasksParams {
  caseSummary: string;
  investigationGoal: string;
  selectedResources: string[];
}

/**
 * Default routing for a generated task.
 * The planner groups tasks by investigative category (not by backend), so we
 * pick a sensible default based on which resources the analyst selected:
 *  - only KB selected  → knowledge-base
 *  - only web selected → open-web
 *  - both selected     → open-web (analyst can toggle per-task)
 * Category keywords hinting at internal documents bias toward KB.
 */
function defaultTaskType(category: string, selectedIds: string[]): SearchType {
  const kbHints = ["rag", "knowledge", "internal", "document", "evidence", "kb"];
  if (kbHints.some((h) => category.toLowerCase().includes(h)))
    return "knowledge-base";

  const types = selectedIds
    .map((id) => resourceById(id)?.type)
    .filter(Boolean) as SearchType[];
  const hasWeb = types.includes("open-web");
  const hasKb = types.includes("knowledge-base");
  if (hasKb && !hasWeb) return "knowledge-base";
  return "open-web";
}

export async function generatePlannerTasks(
  params: GenerateTasksParams
): Promise<PlannerTask[]> {
  const url = `${apiConfig.plannerBaseUrl}/generate-questions`;
  const caseText = [
    params.caseSummary,
    params.investigationGoal ? `Goal: ${params.investigationGoal}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      case: caseText,
      // The planner prompt is metadata-aware; send descriptive resource strings.
      resources: describeResources(params.selectedResources),
    }),
  });

  if (!res.ok) {
    throw new Error(`Planner error ${res.status}: ${await res.text()}`);
  }

  const data = (await res.json()) as ResourceTasksResponse;
  const tasks: PlannerTask[] = [];

  for (const [category, items] of Object.entries(data.resource_tasks ?? {})) {
    for (const item of items) {
      tasks.push({
        id: `${category}-${item.id}-${crypto.randomUUID().slice(0, 8)}`,
        category,
        text: item.text,
        type: defaultTaskType(category, params.selectedResources),
        approved: true,
      });
    }
  }

  return tasks;
}

export async function saveSession(payload: Record<string, unknown>): Promise<void> {
  const url = `${apiConfig.plannerBaseUrl}/session/save`;
  try {
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    // session saving is best-effort
  }
}
