"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Search, FileSearch, Lock } from "lucide-react";
import { TopNav } from "@/components/top-nav";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

import { CaseInput, CaseInputData } from "@/components/phase1/case-input";
import { TaskApproval } from "@/components/phase1/task-approval";
import { SearchResults } from "@/components/phase1/search-results";

import { EvidenceUpload } from "@/components/phase2/evidence-upload";
import { ExtractionProgress } from "@/components/phase2/extraction-progress";
import { EventReview } from "@/components/phase2/event-review";
import { AnalysisResults } from "@/components/phase2/analysis-results";
import { JobLogs } from "@/components/phase2/job-logs";

import {
  CaseDossier,
  JobRecord,
  PlannerTask,
  TaskResult,
} from "@/lib/types";
import { getDossier, saveDossier } from "@/lib/case-store";
import { generatePlannerTasks, saveSession } from "@/lib/services/planner";
import { executeTasks } from "@/lib/services/executor";
import {
  createJob,
  getJob,
  submitReview,
  cancelJob,
} from "@/lib/services/events";

type Tab = "phase1" | "phase2";

export default function CaseWorkspacePage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [dossier, setDossier] = useState<CaseDossier | null>(null);
  const [tab, setTab] = useState<Tab>("phase1");

  // Phase 1 transient state
  const [planning, setPlanning] = useState(false);
  const [executing, setExecuting] = useState(false);
  const [searchProgress, setSearchProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);

  // Phase 2 transient state
  const [job, setJob] = useState<JobRecord | null>(null);
  const [starting, setStarting] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Load dossier
  useEffect(() => {
    const d = getDossier(id);
    if (!d) {
      router.replace("/");
      return;
    }
    setDossier(d);
    if (d.phase === "evidence" || d.phase === "complete") setTab("phase2");
  }, [id, router]);

  const persist = useCallback((updater: (d: CaseDossier) => CaseDossier) => {
    setDossier((prev) => {
      if (!prev) return prev;
      const next = updater(structuredClone(prev));
      saveDossier(next);
      return next;
    });
  }, []);

  // ─── Phase 1 handlers ──────────────────────────────────────────────────────

  const handleGeneratePlan = async (data: CaseInputData) => {
    setPlanning(true);
    try {
      const tasks = await generatePlannerTasks(data);
      persist((d) => {
        d.phase1.caseSummary = data.caseSummary;
        d.phase1.investigationGoal = data.investigationGoal;
        d.phase1.selectedResources = data.selectedResources;
        d.phase1.tasks = tasks;
        d.phase1.tasksGenerated = true;
        d.phase = "search";
        return d;
      });
    } catch (error) {
      alert(
        `Failed to generate plan. Is the Planner backend running on :8000?\n\n${error instanceof Error ? error.message : error
        }`
      );
    } finally {
      setPlanning(false);
    }
  };

  const handleTasksChange = (tasks: PlannerTask[]) =>
    persist((d) => {
      d.phase1.tasks = tasks;
      return d;
    });

  const handleExecuteSearch = async () => {
    if (!dossier) return;
    const approved = dossier.phase1.tasks.filter((t) => t.approved && t.text);
    setExecuting(true);
    setSearchProgress({ done: 0, total: approved.length });
    try {
      const results: TaskResult[] = await executeTasks(approved, (done, total) =>
        setSearchProgress({ done, total })
      );
      persist((d) => {
        d.phase1.results = results;
        d.phase1.searchComplete = true;
        return d;
      });
      // Best-effort session save to the planner backend
      saveSession({
        session_id: dossier.id,
        case_context: dossier.phase1.caseSummary,
        investigation_goal: dossier.phase1.investigationGoal,
        selected_resources: dossier.phase1.selectedResources,
      });
    } catch (error) {
      alert(
        `Search execution failed.\n\n${error instanceof Error ? error.message : error
        }`
      );
    } finally {
      setExecuting(false);
      setSearchProgress(null);
    }
  };

  const proceedToPhase2 = () => {
    persist((d) => {
      if (d.phase === "search") d.phase = "evidence";
      return d;
    });
    setTab("phase2");
  };

  // ─── Phase 2 handlers ──────────────────────────────────────────────────────

  const startPolling = useCallback(
    (jobId: string) => {
      if (pollRef.current) clearInterval(pollRef.current);
      pollRef.current = setInterval(async () => {
        try {
          const record = await getJob(jobId);
          setJob(record);
          persist((d) => {
            d.phase2.status = record.status;
            d.phase2.events = record.review_events;
            d.phase2.artifacts = record.artifacts;
            if (record.status === "completed") d.phase = "complete";
            return d;
          });
          if (
            ["completed", "failed", "cancelled"].includes(record.status) &&
            pollRef.current
          ) {
            clearInterval(pollRef.current);
            pollRef.current = null;
          }
        } catch {
          // backend may be momentarily unavailable; keep polling
        }
      }, 2500);
    },
    [persist]
  );

  // Resume polling if a job exists
  useEffect(() => {
    if (
      dossier?.phase2.jobId &&
      dossier.phase2.status &&
      !["completed", "failed", "cancelled"].includes(dossier.phase2.status)
    ) {
      startPolling(dossier.phase2.jobId);
    }
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dossier?.phase2.jobId]);

  const handleStartExtraction = async (files: File[]) => {
    setStarting(true);
    try {
      const { job_id } = await createJob(files);
      persist((d) => {
        d.phase2.jobId = job_id;
        d.phase2.uploadedFiles = files.map((f) => f.name);
        d.phase2.status = "queued";
        d.phase = "evidence";
        return d;
      });
      const record = await getJob(job_id);
      setJob(record);
      startPolling(job_id);
    } catch (error) {
      alert(
        `Failed to start extraction. Is the Event Extraction backend running on :8001?\n\n${error instanceof Error ? error.message : error
        }`
      );
    } finally {
      setStarting(false);
    }
  };

  const handleSubmitReview = async (selectedIds: number[]) => {
    if (!dossier?.phase2.jobId) return;
    setSubmittingReview(true);
    try {
      await submitReview(dossier.phase2.jobId, selectedIds);
      persist((d) => {
        d.phase2.reviewSubmitted = true;
        return d;
      });
      startPolling(dossier.phase2.jobId);
    } catch (error) {
      alert(`Failed to submit review.\n\n${error instanceof Error ? error.message : error}`);
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleCancelJob = async () => {
    if (!dossier?.phase2.jobId) return;
    await cancelJob(dossier.phase2.jobId);
  };

  if (!dossier) {
    return (
      <div className="flex min-h-screen items-center justify-center text-muted-foreground">
        Loading case...
      </div>
    );
  }

  const phase1Done = dossier.phase1.searchComplete;
  const currentJob = job ?? null;

  return (
    <div className="min-h-screen">
      <TopNav
        right={
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push("/")}
          >
            <ArrowLeft className="h-4 w-4" /> All Cases
          </Button>
        }
      />

      <main className="mx-auto max-w-4xl px-4 py-8 md:px-6">
        {/* Case header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight">{dossier.name}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Case dossier · {dossier.phase1.tasks.length} tasks ·{" "}
            {dossier.phase2.events.length} events
          </p>
        </div>

        {/* Phase tabs */}
        <div className="mb-6 inline-flex rounded-lg border border-border p-1">
          <TabButton
            active={tab === "phase1"}
            onClick={() => setTab("phase1")}
            icon={<Search className="h-4 w-4" />}
            label="Phase 1 · Plan & Search"
          />
          <TabButton
            active={tab === "phase2"}
            onClick={() => phase1Done && setTab("phase2")}
            icon={
              phase1Done ? (
                <FileSearch className="h-4 w-4" />
              ) : (
                <Lock className="h-4 w-4" />
              )
            }
            label="Phase 2 · Evidence Analysis"
            locked={!phase1Done}
          />
        </div>

        {/* Phase 1 */}
        {tab === "phase1" && (
          <div className="space-y-6">
            {!dossier.phase1.tasksGenerated && (
              <CaseInput
                initial={{
                  caseSummary: dossier.phase1.caseSummary,
                  investigationGoal: dossier.phase1.investigationGoal,
                  selectedResources: dossier.phase1.selectedResources,
                }}
                onGenerate={handleGeneratePlan}
                loading={planning}
              />
            )}

            {dossier.phase1.tasksGenerated &&
              !dossier.phase1.searchComplete && (
                <>
                  <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-4 py-2 text-sm">
                    <span className="text-muted-foreground">
                      Case plan generated from your briefing.
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        persist((d) => {
                          d.phase1.tasksGenerated = false;
                          return d;
                        })
                      }
                    >
                      Edit briefing
                    </Button>
                  </div>
                  <TaskApproval
                    tasks={dossier.phase1.tasks}
                    onChange={handleTasksChange}
                    onExecute={handleExecuteSearch}
                    executing={executing}
                    progress={searchProgress}
                  />
                </>
              )}

            {dossier.phase1.searchComplete && (
              <SearchResults
                results={dossier.phase1.results}
                onContinue={proceedToPhase2}
              />
            )}
          </div>
        )}

        {/* Phase 2 */}
        {tab === "phase2" && (
          <div className="space-y-6">
            {!phase1Done && (
              <div className="rounded-lg border border-dashed border-border p-8 text-center text-muted-foreground">
                <Lock className="mx-auto mb-2 h-6 w-6" />
                Complete Phase 1 search before starting evidence analysis.
              </div>
            )}

            {phase1Done && !dossier.phase2.jobId && (
              <EvidenceUpload
                onStart={handleStartExtraction}
                starting={starting}
              />
            )}

            {dossier.phase2.jobId && currentJob && (
              <>
                <ExtractionProgress job={currentJob} onCancel={handleCancelJob} />

                {currentJob.status === "awaiting_review" &&
                  !dossier.phase2.reviewSubmitted && (
                    <EventReview
                      events={currentJob.review_events}
                      onSubmit={handleSubmitReview}
                      submitting={submittingReview}
                    />
                  )}

                {currentJob.status === "completed" && (
                  <AnalysisResults job={currentJob} />
                )}

                <JobLogs
                  jobId={dossier.phase2.jobId}
                  active={
                    !["completed", "failed", "cancelled"].includes(
                      currentJob.status
                    )
                  }
                />
              </>
            )}

            {dossier.phase2.jobId && !currentJob && (
              <div className="rounded-lg border border-border p-8 text-center text-muted-foreground">
                Reconnecting to job {dossier.phase2.jobId.slice(0, 8)}...
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  label,
  locked,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  locked?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={locked}
      className={cn(
        "flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors",
        active
          ? "bg-primary text-primary-foreground"
          : locked
            ? "cursor-not-allowed text-muted-foreground/50"
            : "text-muted-foreground hover:bg-muted"
      )}
    >
      {icon}
      {label}
    </button>
  );
}
