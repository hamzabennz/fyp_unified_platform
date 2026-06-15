"use client";

import { Loader2, Check, X, Circle, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { JobRecord, STEP_LABELS } from "@/lib/types";
import { cn } from "@/lib/utils";

const PIPELINE_STEPS = [
  "validate_input",
  "extract_events",
  "review_events",
  "concepts_induction",
  "synthesize_findings",
  "build_mindmap",
];

export function ExtractionProgress({
  job,
  onCancel,
}: {
  job: JobRecord;
  onCancel?: () => void;
}) {
  const stepStatus = (key: string) => {
    if (key === "concepts_induction") {
      const hasConcepts = job.steps.some((st) => st.key === "concepts_induction");
      if (hasConcepts) return job.steps.find((st) => st.key === "concepts_induction")?.status ?? "pending";

      const csv = job.steps.find((st) => st.key === "build_csv")?.status;
      const kg = job.steps.find((st) => st.key === "build_knowledge_graph")?.status;
      const lloom = job.steps.find((st) => st.key === "lloom_scoring")?.status;

      if (csv === "running" || kg === "running" || lloom === "running") return "running";
      if (csv === "failed" || kg === "failed" || lloom === "failed") return "failed";
      if (lloom === "completed") return "completed";
      if (kg === "completed" || csv === "completed") return "running";

      return "pending";
    }
    const s = job.steps.find((st) => st.key === key);
    return s?.status ?? "pending";
  };

  const statusVariant =
    job.status === "completed"
      ? "success"
      : job.status === "failed"
        ? "destructive"
        : job.status === "cancelled"
          ? "warning"
          : "info";

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Pipeline Progress</CardTitle>
          <Badge variant={statusVariant}>{job.status.replace("_", " ")}</Badge>
        </div>
        <p className="mt-1.5 text-sm text-muted-foreground">{job.message}</p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <div className="mb-1.5 flex justify-between text-xs text-muted-foreground">
            <span>Overall progress</span>
            <span>{job.progress_percent}%</span>
          </div>
          <Progress value={job.progress_percent} />
        </div>

        <div className="space-y-1.5">
          {PIPELINE_STEPS.map((key) => {
            const status = stepStatus(key);
            return (
              <div
                key={key}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 transition-colors",
                  status === "running" && "bg-primary/5"
                )}
              >
                <StepIcon status={status} />
                <span
                  className={cn(
                    "text-sm",
                    status === "completed"
                      ? "text-foreground/70"
                      : status === "running"
                        ? "font-medium text-foreground"
                        : status === "failed"
                          ? "text-red-500"
                          : "text-muted-foreground"
                  )}
                >
                  {STEP_LABELS[key] ?? key}
                </span>
                {key === "review_events" &&
                  job.status === "awaiting_review" && (
                    <Badge variant="warning" className="ml-auto">
                      Awaiting review
                    </Badge>
                  )}
              </div>
            );
          })}
        </div>

        {job.error && (
          <div className="flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/5 p-3 text-sm text-red-500">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{job.error}</span>
          </div>
        )}

        {onCancel &&
          !["completed", "failed", "cancelled"].includes(job.status) && (
            <Button variant="outline" size="sm" onClick={onCancel}>
              Cancel Job
            </Button>
          )}
      </CardContent>
    </Card>
  );
}

function StepIcon({ status }: { status: string }) {
  if (status === "completed")
    return (
      <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground">
        <Check className="h-3.5 w-3.5" />
      </div>
    );
  if (status === "running")
    return (
      <div className="flex h-6 w-6 items-center justify-center">
        <Loader2 className="h-4 w-4 animate-spin text-primary" />
      </div>
    );
  if (status === "failed")
    return (
      <div className="flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-white">
        <X className="h-3.5 w-3.5" />
      </div>
    );
  return (
    <div className="flex h-6 w-6 items-center justify-center">
      <Circle className="h-3 w-3 text-muted-foreground" />
    </div>
  );
}
