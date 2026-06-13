/**
 * Open Deep Research (ODR) service client.
 * Talks to the LangGraph server (default :2024) via /runs/wait.
 */

import { apiConfig } from "@/lib/config";

export async function performWebSearch(query: string): Promise<string> {
  const url = `${apiConfig.langgraphBaseUrl}/runs/wait`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      assistant_id: apiConfig.searchAssistantId,
      input: {
        messages: [{ role: "user", content: query }],
      },
    }),
  });

  if (!res.ok) {
    throw new Error(`ODR error ${res.status}: ${await res.text()}`);
  }

  const data = await res.json();
  // LangGraph returns the final state; final_report holds the markdown report
  return (
    data.final_report ||
    data?.output?.final_report ||
    (typeof data === "string" ? data : JSON.stringify(data, null, 2))
  );
}
