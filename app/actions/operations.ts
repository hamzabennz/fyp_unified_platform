"use server";

import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { downloadFileBuffer } from "@/lib/minio";
import { apiConfig } from "@/lib/config";
import { mocks } from "@/lib/mocks";

export async function createOperation(workspaceId: string, type: string, result?: any) {
    const op = await db.operation.create({
        data: {
            workspaceId,
            type,
            status: "RUNNING",
            result: result || {},
        },
    });
    revalidatePath(`/case/${workspaceId}`);
    return op;
}

export async function updateOperation(id: string, status: string, result?: any) {
    const data: any = { status };
    if (result !== undefined) data.result = result;

    const op = await db.operation.update({
        where: { id },
        data,
    });
    revalidatePath(`/case/${op.workspaceId}`);
    return op;
}

export async function deleteOperation(id: string) {
    const op = await db.operation.delete({
        where: { id },
    });
    revalidatePath(`/case/${op.workspaceId}`);
    return op;
}

export async function triggerEventExtraction(workspaceId: string) {
    const op = await createOperation(workspaceId, "EVENTS");

    try {
        if (apiConfig.useMocks || process.env.USE_MOCKS === 'true') {
            await new Promise(resolve => setTimeout(resolve, 1000));
            await updateOperation(op.id, "COMPLETED", {
                job_id: mocks.events.getJob.job_id,
                artifacts: mocks.events.getJob.artifacts
            });
            return op.id;
        }

        const searchOp = await db.operation.findFirst({
            where: { workspaceId, type: "SEARCH", status: "COMPLETED" },
            orderBy: { createdAt: "desc" }
        });

        const judgeOp = await db.operation.findFirst({
            where: { workspaceId, type: "JUDGE", status: "COMPLETED" },
            orderBy: { createdAt: "desc" }
        });

        let selectedTaskIds: string[] | null = null;
        if (judgeOp && judgeOp.result && (judgeOp.result as any).selectedIds) {
            selectedTaskIds = (judgeOp.result as any).selectedIds;
        }

        let validSources = new Set<string>();
        if (searchOp && searchOp.result) {
            const results = (searchOp.result as any).results || [];
            for (const r of results) {
                if (selectedTaskIds && !selectedTaskIds.includes(r.taskId)) continue;

                if (r.type === "knowledge-base" && r.sources) {
                    r.sources.forEach((s: string) => validSources.add(s));
                }
            }
        }

        let evidences = await db.evidence.findMany({ where: { workspaceId } });
        // Only use evidences that were identified as relevant by the RAG search
        evidences = evidences.filter(ev => validSources.has(ev.originalName) || validSources.has(ev.filename));

        if (evidences.length === 0) throw new Error("No relevant evidence found from search to extract");

        const formData = new FormData();
        for (const ev of evidences) {
            const buffer = await downloadFileBuffer(ev.storagePath);
            const blob = new Blob([buffer as any], { type: ev.mimeType });
            formData.append("files", blob, ev.originalName);
        }

        const targetUrl = `${apiConfig.eventsTargetUrl}/jobs`;
        const res = await fetch(targetUrl, {
            method: "POST",
            body: formData,
        });

        if (!res.ok) {
            throw new Error(`Event job error ${res.status}: ${await res.text()}`);
        }

        const data = await res.json();

        // RUNNING because we must wait for it to finish!
        await updateOperation(op.id, "RUNNING", { job_id: data.job_id });
        return op.id;
    } catch (error) {
        await updateOperation(op.id, "FAILED", { error: String(error) });
        throw error;
    }
}

export async function triggerPlanner(workspaceId: string, summary: string, goal: string, kbDescription: string = "") {
    const op = await createOperation(workspaceId, "PLANNER");
    try {
        if (apiConfig.useMocks || process.env.USE_MOCKS === 'true') {
            await new Promise(resolve => setTimeout(resolve, 1000));
            const rawTasks = mocks.planner.generateQuestions.resource_tasks;
            const tasks: any[] = [];
            for (const [category, items] of Object.entries(rawTasks)) {
                for (const item of items) {
                    tasks.push({
                        id: `${category}-${item.id}-${crypto.randomUUID().slice(0, 8)}`,
                        category,
                        text: item.text,
                        type: category.toLowerCase().includes("public records") ? "knowledge-base" : "open-web",
                        approved: true,
                    });
                }
            }
            await updateOperation(op.id, "COMPLETED", { tasks });
            return op.id;
        }

        const caseText = [
            summary,
            goal ? `Goal: ${goal}` : "",
            kbDescription ? `Internal Knowledge Base Description: ${kbDescription}` : "",
        ].filter(Boolean).join("\n\n");

        const targetUrl = `${apiConfig.plannerTargetUrl}/generate-questions`;
        const res = await fetch(targetUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                case: caseText,
                resources: ["web search", "public records"]
            }),
        });

        if (!res.ok) {
            throw new Error(`Planner error ${res.status}: ${await res.text()}`);
        }

        const data = await res.json();
        const tasks: any[] = [];
        const kbHints = ["rag", "knowledge", "internal", "document", "evidence", "kb", "public records"];
        for (const [category, items] of Object.entries(data.resource_tasks ?? {})) {
            const isKb = kbHints.some((h) => category.toLowerCase().includes(h));
            for (const item of (items as any[])) {
                tasks.push({
                    id: `${category}-${item.id}-${crypto.randomUUID().slice(0, 8)}`,
                    category,
                    text: item.text,
                    type: isKb ? "knowledge-base" : "open-web",
                    approved: true,
                });
            }
        }
        await updateOperation(op.id, "COMPLETED", { tasks });
        return op.id;
    } catch (error) {
        await updateOperation(op.id, "FAILED", { error: String(error) });
        throw error;
    }
}

export async function triggerSearch(workspaceId: string, tasks: any[]) {
    const op = await createOperation(workspaceId, "SEARCH");
    try {
        if (apiConfig.useMocks || process.env.USE_MOCKS === 'true') {
            await new Promise(resolve => setTimeout(resolve, 2000));
            // Fetch real evidences to attach as sources to RAG mocks
            const evidences = await db.evidence.findMany({ where: { workspaceId } });
            const mockSources = evidences.length > 0 ? [evidences[0].filename] : ["mock_doc.pdf"];

            const results = tasks.map(t => {
                if (t.type === "knowledge-base") {
                    return {
                        taskId: t.id,
                        type: t.type,
                        query: t.text,
                        content: "## Result 1 — " + mockSources[0] + " (95% relevant)\n\nMocked RAG extraction from this internal document. Mentions relevant case entity.",
                        success: true,
                        sources: mockSources
                    };
                } else {
                    return {
                        taskId: t.id,
                        type: t.type,
                        query: t.text,
                        content: "Mock search result from Open Deep Research for " + t.text,
                        success: true
                    };
                }
            });
            await updateOperation(op.id, "COMPLETED", { results });
            return op.id;
        }

        // REAL MODE EXECUTION
        const results = [];
        for (const t of tasks) {
            try {
                if (t.type === "open-web") {
                    const res = await fetch(`${apiConfig.odrTargetUrl}/runs/wait`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            assistant_id: apiConfig.searchAssistantId,
                            input: { messages: [{ role: "user", content: t.text }] },
                        }),
                    });
                    if (!res.ok) throw new Error(`ODR error ${res.status}`);
                    const data = await res.json();
                    const report = data.final_report || data?.output?.final_report || JSON.stringify(data, null, 2);
                    results.push({
                        taskId: t.id,
                        type: "open-web",
                        query: t.text,
                        content: report,
                        success: true
                    });
                } else {
                    // knowledge-base
                    const res = await fetch(`${apiConfig.ragTargetUrl}/query`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            payload: { query: t.text, top_k: 5, strategy: "semantic", show_text: true },
                        }),
                    });
                    if (!res.ok) throw new Error(`RAG error ${res.status}`);
                    const data = await res.json();
                    const chunks = data.results || [];
                    const content = chunks
                        .map((c: any, i: number) => {
                            const pct = ((1 + c.similarity_score) * 50).toFixed(1);
                            return `## Result ${i + 1} — ${c.source} (${pct}% relevant)\n\n${c.text}`;
                        })
                        .join("\n\n---\n\n");
                    results.push({
                        taskId: t.id,
                        type: "knowledge-base",
                        query: t.text,
                        content: content || "_No matching documents found in the knowledge base._",
                        sources: chunks.map((c: any) => c.source),
                        ragChunks: chunks,
                        success: true,
                    });
                }
            } catch (err: any) {
                results.push({
                    taskId: t.id,
                    type: t.type,
                    query: t.text,
                    content: "",
                    success: false,
                    error: String(err.message || err)
                });
            }
        }

        await updateOperation(op.id, "COMPLETED", { results });
        return op.id;
    } catch (error) {
        await updateOperation(op.id, "FAILED", { error: String(error) });
        throw error;
    }
}

export async function triggerJudge(workspaceId: string, caseSummary: string, investigationGoal: string) {
    const op = await createOperation(workspaceId, "JUDGE");
    try {
        const searchOp = await db.operation.findFirst({
            where: { workspaceId, type: "SEARCH", status: "COMPLETED" },
            orderBy: { createdAt: "desc" }
        });

        if (!searchOp || !searchOp.result) {
            throw new Error("No search results found to judge");
        }

        const searchResults = (searchOp.result as any).results || [];
        if (searchResults.length === 0) {
            await updateOperation(op.id, "COMPLETED", { classifications: [] });
            return op.id;
        }

        const formatForJudge = searchResults.map((r: any) => ({
            id: r.taskId,
            query: r.query,
            result: r.content.substring(0, 4000), // truncate to avoid massive payloads
            resource: r.type
        }));

        const res = await fetch(`${apiConfig.judgeTargetUrl}/evaluate`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                case_summary: caseSummary || "Investigation case",
                investigation_goal: investigationGoal || "Find evidence",
                search_results: formatForJudge
            }),
        });

        if (!res.ok) throw new Error(`Judge error ${res.status}: ${await res.text()}`);

        const data = await res.json();

        // Save classifications
        await updateOperation(op.id, "COMPLETED", { classifications: data.classifications });
        return op.id;
    } catch (error) {
        await updateOperation(op.id, "FAILED", { error: String(error) });
        throw error;
    }
}
