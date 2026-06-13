"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export interface Step {
  key: string;
  label: string;
  description?: string;
}

interface StepperProps {
  steps: Step[];
  /** Index of the active step */
  current: number;
  /** Keys of completed steps */
  completed: string[];
  onStepClick?: (index: number) => void;
}

export function WorkflowStepper({
  steps,
  current,
  completed,
  onStepClick,
}: StepperProps) {
  return (
    <div className="flex items-center w-full">
      {steps.map((step, i) => {
        const isDone = completed.includes(step.key);
        const isActive = i === current;
        const clickable = onStepClick && (isDone || i <= current);
        return (
          <div key={step.key} className="flex items-center flex-1 last:flex-none">
            <button
              type="button"
              disabled={!clickable}
              onClick={() => clickable && onStepClick?.(i)}
              className={cn(
                "flex flex-col items-center gap-2 group",
                clickable ? "cursor-pointer" : "cursor-default"
              )}
            >
              <div
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-full border-2 text-sm font-semibold transition-all",
                  isDone
                    ? "border-primary bg-primary text-primary-foreground"
                    : isActive
                      ? "border-primary text-primary bg-primary/10 pulse-ring"
                      : "border-border text-muted-foreground bg-background"
                )}
              >
                {isDone ? <Check className="h-4 w-4" /> : i + 1}
              </div>
              <span
                className={cn(
                  "text-xs font-medium whitespace-nowrap transition-colors",
                  isActive
                    ? "text-foreground"
                    : isDone
                      ? "text-foreground/70"
                      : "text-muted-foreground"
                )}
              >
                {step.label}
              </span>
            </button>
            {i < steps.length - 1 && (
              <div
                className={cn(
                  "h-0.5 flex-1 mx-2 mb-6 rounded transition-colors",
                  completed.includes(step.key) ? "bg-primary" : "bg-border"
                )}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
