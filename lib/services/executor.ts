/**
 * Task execution orchestrator.
 * Routes each approved planner task to the appropriate backend and
 * normalizes the response into a TaskResult.
 */

import { PlannerTask, TaskResult } from "@/lib/types";
import { performWebSearch } from "./odr";
import { performRagQuery } from "./rag";

export async function executeTask(task: PlannerTask): Promise<TaskResult> {
  try {
    if (task.type === "open-web") {
      const report = await performWebSearch(task.text);
      return {
        taskId: task.id,
        type: "open-web",
        query: task.text,
        content: report,
        success: true,
      };
    }

    // knowledge-base
    const chunks = await performRagQuery(task.text, 5);
    const content = chunks
      .map((c, i) => {
        const pct = ((1 + c.similarity_score) * 50).toFixed(1);
        return `## Result ${i + 1} — ${c.source} (${pct}% relevant)\n\n${c.text}`;
      })
      .join("\n\n---\n\n");

    return {
      taskId: task.id,
      type: "knowledge-base",
      query: task.text,
      content: content || "_No matching documents found in the knowledge base._",
      sources: chunks.map((c) => c.source),
      ragChunks: chunks,
      success: true,
    };
  } catch (error) {
    return {
      taskId: task.id,
      type: task.type,
      query: task.text,
      content: "",
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

export async function executeTasks(
  tasks: PlannerTask[],
  onProgress?: (done: number, total: number) => void
): Promise<TaskResult[]> {
  const results: TaskResult[] = [];
  let done = 0;
  // Run sequentially to keep backends from being overwhelmed during a demo
  for (const task of tasks) {
    const result = await executeTask(task);
    results.push(result);
    done += 1;
    onProgress?.(done, tasks.length);
  }
  return results;
}
