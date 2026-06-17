"use client";

import { useState, useEffect } from "react";
import { Evidence, Operation } from "@prisma/client";
import { Upload, FileText, Trash2, Loader2, Play, Info, X, Eye } from "lucide-react";
import { getEvidenceUrl } from "@/app/actions/evidence";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { uploadEvidence, deleteEvidence } from "@/app/actions/evidence";
import { triggerEventExtraction, triggerPlanner, triggerSearch, triggerJudge, deleteOperation, updateOperation } from "@/app/actions/operations";
import { getJob, submitReview } from "@/lib/services/events";
import { cn } from "@/lib/utils";

import { WorkflowStepper, Step } from "@/components/workflow-stepper";
import { TaskApproval } from "@/components/phase1/task-approval";
import { SearchResults } from "@/components/phase1/search-results";
import { ExtractionProgress } from "@/components/phase2/extraction-progress";
import { EventReview } from "@/components/phase2/event-review";
import { AnalysisResults } from "@/components/phase2/analysis-results";
import { JobLogs } from "@/components/phase2/job-logs";
import { PlannerTask, TaskResult } from "@/lib/types";

type WorkspaceProps = {
    id: string;
    name: string;
    caseSummary: string | null;
    investigationGoal: string | null;
    evidences: Evidence[];
    operations: Operation[];
};

const WORKFLOW_STEPS: Step[] = [
    { key: "planner", label: "Planning" },
    { key: "search", label: "Search" },
    { key: "judge", label: "Judge" },
    { key: "extract", label: "Evidence Analysis" },
];

export default function WorkspaceClient({ workspace }: { workspace: WorkspaceProps }) {
    const [uploading, setUploading] = useState(false);
    const [showContext, setShowContext] = useState(false);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [previewName, setPreviewName] = useState<string | null>(null);

    // Derived state from operations
    const plannerOp = workspace.operations.find(o => o.type === "PLANNER");
    const searchOp = workspace.operations.find(o => o.type === "SEARCH");
    const judgeOp = workspace.operations.find(o => o.type === "JUDGE");
    const eventsOp = workspace.operations.find(o => o.type === "EVENTS");

    const completedSteps: string[] = [];
    if (judgeOp?.status === "COMPLETED") completedSteps.push("planner", "search", "judge");
    else if (searchOp?.status === "COMPLETED") completedSteps.push("planner", "search");
    else if (plannerOp?.status === "COMPLETED") completedSteps.push("planner");

    if (eventsOp?.status === "COMPLETED") completedSteps.push("extract");

    const [activeStep, setActiveStep] = useState<number>(completedSteps.length === 4 ? 3 : completedSteps.length);

    // Planner UI State
    const [startingPlanner, setStartingPlanner] = useState(false);
    const [plannerTasks, setPlannerTasks] = useState<PlannerTask[]>([]);
    const [kbDescription, setKbDescription] = useState("");

    // Sync from server when planner completes
    useEffect(() => {
        if (plannerOp?.result && typeof plannerOp.result === 'object' && 'tasks' in plannerOp.result) {
            setPlannerTasks((plannerOp.result as any).tasks);
        }
    }, [plannerOp?.result]);

    const [eventJob, setEventJob] = useState<any>(null);

    useEffect(() => {
        if (!eventsOp || !eventsOp.result) {
            setEventJob(null);
            return;
        }
        const result = eventsOp.result as any;
        const jobId = result.job_id;
        if (!jobId) return;

        let cancelled = false;
        let interval: NodeJS.Timeout;

        const pollJob = async () => {
            try {
                const job = await getJob(jobId);
                if (cancelled) return;
                setEventJob(job);

                if (eventsOp.status === "RUNNING") {
                    if (job.status === "completed" || job.status === "failed") {
                        await updateOperation(eventsOp.id, job.status === "completed" ? "COMPLETED" : "FAILED", {
                            ...result,
                            artifacts: job.artifacts || [],
                            job_status: job.status,
                            error: job.error
                        });
                    }
                }
            } catch (e) {
                console.error("Polling job failed:", e);
            }
        };

        pollJob();
        if (eventsOp.status === "RUNNING") {
            interval = setInterval(pollJob, 3000);
        }

        return () => {
            cancelled = true;
            if (interval) clearInterval(interval);
        };
    }, [eventsOp?.id, eventsOp?.status, (eventsOp?.result as any)?.job_id]);

    const [startingSearch, setStartingSearch] = useState(false);
    const [startingJudge, setStartingJudge] = useState(false);
    const [submittingReview, setSubmittingReview] = useState(false);

    // Extract used sources from RAG results
    const usedSources = new Set<string>();
    if (searchOp?.result && (searchOp.result as any).results) {
        for (const res of (searchOp.result as any).results) {
            if (res.sources) {
                res.sources.forEach((s: string) => usedSources.add(s));
            }
        }
    }

    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files || e.target.files.length === 0) return;
        const files = Array.from(e.target.files);

        setUploading(true);
        try {
            for (const file of files) {
                const formData = new FormData();
                formData.append("file", file);
                await uploadEvidence(workspace.id, formData);
            }
        } catch (err) {
            alert("Failed to upload evidence");
        } finally {
            setUploading(false);
            e.target.value = "";
        }
    };

    const handleStartPlanner = async () => {
        setStartingPlanner(true);
        try {
            await triggerPlanner(workspace.id, workspace.caseSummary || "", workspace.investigationGoal || "", kbDescription);
        } catch (e: any) {
            alert("Planner failed: " + e.message);
        } finally {
            setStartingPlanner(false);
        }
    };

    const handleStartSearch = async () => {
        setStartingSearch(true);
        try {
            await triggerSearch(workspace.id, plannerTasks.filter(t => t.approved));
        } catch (e: any) {
            alert("Search failed: " + e.message);
        } finally {
            setStartingSearch(false);
        }
    };

    const handleStartJudge = async () => {
        setStartingJudge(true);
        try {
            await triggerJudge(workspace.id, workspace.caseSummary || "", workspace.investigationGoal || "");
        } catch (e: any) {
            alert("Judge failed: " + e.message);
        } finally {
            setStartingJudge(false);
        }
    };

    const handleStartExtraction = async () => {
        try {
            await triggerEventExtraction(workspace.id);
        } catch (e: any) {
            alert("Extraction failed: " + e.message);
        }
    };

    const handleRetryPlanner = async () => {
        if (eventsOp) await deleteOperation(eventsOp.id);
        if (judgeOp) await deleteOperation(judgeOp.id);
        if (searchOp) await deleteOperation(searchOp.id);
        if (plannerOp) await deleteOperation(plannerOp.id);
        setPlannerTasks([]);
        setActiveStep(0);
    };

    const handleRetrySearch = async () => {
        if (eventsOp) await deleteOperation(eventsOp.id);
        if (judgeOp) await deleteOperation(judgeOp.id);
        if (searchOp) await deleteOperation(searchOp.id);
        setActiveStep(1);
    };

    const handleRetryJudge = async () => {
        if (eventsOp) await deleteOperation(eventsOp.id);
        if (judgeOp) await deleteOperation(judgeOp.id);
        setActiveStep(2);
    };

    const handleRetryEvents = async () => {
        if (eventsOp) await deleteOperation(eventsOp.id);
        setActiveStep(3);
    };

    const handlePreview = async (id: string, filename: string) => {
        try {
            const url = await getEvidenceUrl(id);
            setPreviewUrl(url);
            setPreviewName(filename);
        } catch (err) {
            alert("Failed to load file preview");
        }
    };

    return (
        <div className="flex h-full w-full">
            {/* SIDE PANEL */}
            <div className="w-80 border-r bg-muted/20 flex flex-col">
                <div className="p-4 border-b bg-muted/40">
                    <h2 className="font-semibold text-lg">{workspace.name}</h2>
                </div>

                <div className="p-4 flex-1 overflow-y-auto space-y-6">
                    <div className="space-y-2">
                        <h3 className="text-xs font-semibold uppercase text-muted-foreground">Context</h3>
                        <Button variant="outline" className="w-full justify-between" onClick={() => setShowContext(true)}>
                            View Goal & Summary <Info className="h-4 w-4 text-muted-foreground" />
                        </Button>
                    </div>

                    <div className="space-y-2">
                        <h3 className="text-xs font-semibold uppercase text-muted-foreground">Evidence</h3>
                        {workspace.evidences.length === 0 ? (
                            <div className="text-center py-6 text-sm text-muted-foreground border border-dashed rounded-lg bg-background">
                                No evidence uploaded
                            </div>
                        ) : (
                            <ul className="space-y-2">
                                {workspace.evidences.map((e) => {
                                    return (
                                        <li key={e.id} className="flex flex-col p-2 rounded-md bg-background border text-sm shadow-sm group">
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-2 overflow-hidden flex-1 cursor-pointer hover:underline" onClick={() => handlePreview(e.id, e.filename)}>
                                                    <FileText className="h-4 w-4 shrink-0 text-primary" />
                                                    <span className="truncate" title={e.filename}>{e.filename}</span>
                                                </div>
                                                <div className="flex gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <Button variant="ghost" size="icon" className="h-6 w-6 text-primary" onClick={() => handlePreview(e.id, e.filename)}>
                                                        <Eye className="h-3 w-3" />
                                                    </Button>
                                                    <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => deleteEvidence(e.id, workspace.id)}>
                                                        <Trash2 className="h-3 w-3" />
                                                    </Button>
                                                </div>
                                            </div>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </div>

                    {usedSources.size > 0 && (
                        <div className="space-y-2">
                            <h3 className="text-xs font-semibold uppercase text-primary">Relevant Documents (RAG)</h3>
                            <ul className="space-y-2">
                                {Array.from(usedSources).map((sourceName, idx) => {
                                    const matchingEvidence = workspace.evidences.find(e =>
                                        e.filename === sourceName ||
                                        e.filename.includes(sourceName) ||
                                        sourceName.includes(e.filename) ||
                                        e.filename.replace(/\.[^/.]+$/, "") === sourceName.replace(/\.[^/.]+$/, "")
                                    );
                                    return (
                                        <li
                                            key={idx}
                                            className="flex flex-col p-2 rounded-md bg-primary/5 border border-primary/20 text-sm shadow-sm cursor-pointer hover:underline"
                                            onClick={() => {
                                                if (matchingEvidence) {
                                                    handlePreview(matchingEvidence.id, matchingEvidence.filename);
                                                } else {
                                                    alert("File not found in current workspace");
                                                }
                                            }}
                                        >
                                            <div className="flex items-center gap-2 overflow-hidden">
                                                <FileText className="h-4 w-4 shrink-0 text-primary" />
                                                <span className="truncate font-medium text-primary" title={sourceName}>{sourceName}</span>
                                            </div>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    )}
                </div>

                <div className="p-4 border-t bg-background">
                    <label className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-primary/50 bg-primary/5 px-4 py-3 text-sm font-medium text-primary hover:bg-primary/10 transition-colors">
                        {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                        {uploading ? "Uploading..." : "Upload File"}
                        <input type="file" className="hidden" multiple onChange={handleUpload} accept=".pdf,.txt,.json,.csv" />
                    </label>
                </div>
            </div>

            {/* MAIN AREA */}
            <div className="flex-1 flex flex-col bg-background overflow-hidden">
                <div className="border-b px-8 py-5">
                    <WorkflowStepper
                        steps={WORKFLOW_STEPS}
                        current={activeStep}
                        completed={completedSteps}
                        onStepClick={setActiveStep}
                    />
                </div>

                <div className="flex-1 p-8 overflow-y-auto">
                    {/* STEP 1: PLANNER */}
                    {activeStep === 0 && (
                        <div className="max-w-3xl mx-auto space-y-6">
                            {!plannerOp ? (
                                <Card className="p-12 flex flex-col items-center justify-center text-center">
                                    <div className="h-16 w-16 bg-primary/10 text-primary rounded-full flex items-center justify-center mb-4">
                                        <Play className="h-8 w-8 ml-1" />
                                    </div>
                                    <h2 className="text-xl font-bold mb-2">Generate Investigation Plan</h2>
                                    <p className="text-muted-foreground max-w-md mb-6">
                                        The AI lead will analyze your case summary and goal to break down the investigation into actionable search tasks.
                                    </p>
                                    <div className="w-full max-w-md mb-6 space-y-2 text-left">
                                        <label className="text-sm font-medium">Internal Knowledge Base Description (Optional)</label>
                                        <textarea
                                            className="flex min-h-[80px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                                            placeholder="Describe what kind of data is in your internal knowledge base..."
                                            value={kbDescription}
                                            onChange={(e) => setKbDescription(e.target.value)}
                                        />
                                    </div>
                                    <Button onClick={handleStartPlanner} disabled={startingPlanner} size="lg" className="w-full max-w-xs">
                                        {startingPlanner ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Generating...</> : "Start Planning"}
                                    </Button>
                                </Card>
                            ) : (
                                <div className="space-y-4">
                                    <TaskApproval
                                        tasks={plannerTasks}
                                        onChange={setPlannerTasks}
                                        onExecute={handleStartSearch}
                                        executing={startingSearch}
                                        progress={null}
                                        readOnly={!!searchOp}
                                    />
                                    <div className="flex justify-between items-center mt-4">
                                        <Button variant="destructive" onClick={handleRetryPlanner}>
                                            Cancel & Retry Strategy
                                        </Button>
                                        {searchOp && (
                                            <Button onClick={() => setActiveStep(1)}>Next Step</Button>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* STEP 2: SEARCH */}
                    {activeStep === 1 && (
                        <div className="max-w-3xl mx-auto">
                            {!searchOp ? (
                                <Card className="p-12 flex flex-col items-center justify-center text-center">
                                    <h2 className="text-xl font-bold mb-2">Execute approved tasks</h2>
                                    <p className="text-muted-foreground mb-6">
                                        This will trigger Open Deep Research and RAG queries.
                                    </p>
                                    <Button onClick={handleStartSearch} disabled={startingSearch} size="lg">Execute Searches</Button>
                                </Card>
                            ) : (
                                <div className="space-y-4">
                                    <SearchResults
                                        results={(searchOp.result as any)?.results || []}
                                        continueLabel="Proceed to LLM Judge"
                                        onContinue={() => setActiveStep(2)}
                                    />
                                    <div className="flex justify-start mt-4">
                                        <Button variant="destructive" onClick={handleRetrySearch}>
                                            Cancel & Retry Search
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* STEP 3: JUDGE */}
                    {activeStep === 2 && (
                        <div className="max-w-3xl mx-auto">
                            {!judgeOp ? (
                                <Card className="p-12 flex flex-col items-center justify-center text-center">
                                    <h2 className="text-xl font-bold mb-2">Evaluate Search Results</h2>
                                    <p className="text-muted-foreground mb-6">
                                        Use an LLM Judge to flag the relevance of search results to the case.
                                    </p>
                                    <Button onClick={handleStartJudge} disabled={startingJudge} size="lg">Run Judge</Button>
                                </Card>
                            ) : (
                                <div className="space-y-4">
                                    <SearchResults
                                        results={(searchOp?.result as any)?.results || []}
                                        classifications={judgeOp?.result ? (judgeOp.result as any).classifications : []}
                                        allowSelection={true}
                                        continueLabel="Proceed to Evidence Analysis"
                                        onContinue={async (selectedIds) => {
                                            if (selectedIds && judgeOp) {
                                                await updateOperation(judgeOp.id, judgeOp.status, {
                                                    ...(judgeOp.result as any),
                                                    selectedIds
                                                });
                                            }
                                            setActiveStep(3);
                                        }}
                                    />
                                    <div className="flex justify-start mt-4">
                                        <Button variant="destructive" onClick={handleRetryJudge}>
                                            Cancel & Retry Judge
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* STEP 4: EXTRACT */}
                    {activeStep === 3 && (
                        <div className="max-w-3xl mx-auto">
                            {!eventsOp ? (
                                <Card className="p-12 flex flex-col items-center justify-center text-center">
                                    <h2 className="text-xl font-bold mb-2">Forensic Event Extraction</h2>
                                    <p className="text-muted-foreground mb-6">
                                        Process all uploaded evidence files to extract a structured timeline of entities and events.
                                    </p>
                                    <Button onClick={handleStartExtraction} disabled={workspace.evidences.length === 0} size="lg">
                                        Start Extraction
                                    </Button>
                                    {workspace.evidences.length === 0 && <p className="text-sm text-destructive mt-4">Please upload evidence files first.</p>}
                                </Card>
                            ) : (
                                <div className="space-y-6">
                                    <ExtractionProgress
                                        job={eventJob || { status: eventsOp.status as any, progress_percent: eventsOp.status === 'COMPLETED' ? 100 : 0, steps: [] } as any}
                                        onCancel={() => { }}
                                    />
                                    {eventJob?.status === "awaiting_review" && eventJob?.review_events && (
                                        <EventReview
                                            events={eventJob.review_events}
                                            onSubmit={async (selectedIds) => {
                                                try {
                                                    setSubmittingReview(true);
                                                    await submitReview(eventJob.job_id, selectedIds);
                                                } catch (e) {
                                                    alert("Failed to submit review");
                                                } finally {
                                                    setSubmittingReview(false);
                                                }
                                            }}
                                            submitting={submittingReview}
                                        />
                                    )}
                                    {eventsOp.status === "COMPLETED" && (
                                        <AnalysisResults job={eventJob || {
                                            job_id: (eventsOp.result as any)?.job_id,
                                            artifacts: (eventsOp.result as any)?.artifacts || []
                                        } as any} />
                                    )}
                                    <div className="flex justify-start mt-4">
                                        <Button variant="destructive" onClick={handleRetryEvents}>
                                            Cancel & Retry Extraction
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Modal for Context */}
            {showContext && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <Card className="w-full max-w-2xl max-h-[80vh] flex flex-col bg-background">
                        <div className="p-6 border-b flex justify-between items-center">
                            <h2 className="text-xl font-bold">Investigation Context</h2>
                            <Button variant="ghost" size="icon" onClick={() => setShowContext(false)}>
                                <X className="h-4 w-4" />
                            </Button>
                        </div>
                        <div className="p-6 overflow-y-auto space-y-6">
                            <div>
                                <h3 className="font-semibold text-lg mb-2">Goal</h3>
                                <p className="text-muted-foreground whitespace-pre-wrap">{workspace.investigationGoal || "None specified"}</p>
                            </div>
                            <div>
                                <h3 className="font-semibold text-lg mb-2">Summary</h3>
                                <p className="text-muted-foreground whitespace-pre-wrap">{workspace.caseSummary || "None specified"}</p>
                            </div>
                        </div>
                    </Card>
                </div>
            )}

            {/* Modal for File Preview */}
            {previewUrl && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <Card className="w-full max-w-4xl max-h-[90vh] h-[90vh] flex flex-col bg-background">
                        <div className="p-4 border-b flex justify-between items-center">
                            <h2 className="text-lg font-bold truncate pr-4">{previewName}</h2>
                            <Button variant="ghost" size="icon" onClick={() => { setPreviewUrl(null); setPreviewName(null); }}>
                                <X className="h-4 w-4" />
                            </Button>
                        </div>
                        <div className="flex-1 overflow-hidden p-2">
                            {previewUrl.startsWith("mock://") ? (
                                <div className="h-full flex items-center justify-center text-muted-foreground">
                                    Preview not available in Mock Mode
                                </div>
                            ) : previewName?.endsWith(".txt") || previewName?.endsWith(".csv") || previewName?.endsWith(".json") ? (
                                <iframe src={previewUrl} className="w-full h-full bg-white rounded" />
                            ) : (
                                <iframe src={previewUrl} className="w-full h-full rounded" />
                            )}
                        </div>
                    </Card>
                </div>
            )}
        </div>
    );
}
