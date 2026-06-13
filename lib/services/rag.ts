/**
 * RAG service client.
 * Calls the local Next.js proxy (/api/rag-proxy) which forwards to the
 * fyp_rag Flask service (default :5000) to avoid CORS issues.
 */

import { apiConfig } from "@/lib/config";
import { RagChunk } from "@/lib/types";

interface RagQueryResponse {
  results: RagChunk[];
}

export async function performRagQuery(
  query: string,
  topK = 5
): Promise<RagChunk[]> {
  const res = await fetch(`${apiConfig.ragProxyUrl}/query`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      payload: {
        query,
        top_k: topK,
        strategy: "semantic",
        show_text: true,
      },
    }),
  });

  if (!res.ok) {
    throw new Error(`RAG error ${res.status}: ${await res.text()}`);
  }

  const data = (await res.json()) as RagQueryResponse;
  return data.results ?? [];
}
