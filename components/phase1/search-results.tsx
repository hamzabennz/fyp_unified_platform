"use client";

import { useState } from "react";
import {
  Globe,
  Database,
  ChevronDown,
  CheckCircle2,
  XCircle,
  ArrowRight,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Markdown } from "@/components/ui/markdown";
import { TaskResult } from "@/lib/types";
import { cn } from "@/lib/utils";

export function SearchResults({
  results,
  onContinue,
}: {
  results: TaskResult[];
  onContinue: () => void;
}) {
  const successCount = results.filter((r) => r.success).length;

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="flex items-center justify-between p-4">
          <div>
            <p className="font-medium">Search Complete</p>
            <p className="text-sm text-muted-foreground">
              {successCount} of {results.length} tasks returned results
            </p>
          </div>
          <Button onClick={onContinue}>
            Proceed to Evidence Analysis <ArrowRight className="h-4 w-4" />
          </Button>
        </CardContent>
      </Card>

      {results.map((result) => (
        <ResultCard key={result.taskId} result={result} />
      ))}
    </div>
  );
}

function ResultCard({ result }: { result: TaskResult }) {
  const [open, setOpen] = useState(false);

  return (
    <Card>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-3 p-4 text-left"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={cn(
              "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
              result.type === "open-web"
                ? "bg-blue-500/10 text-blue-500"
                : "bg-purple-500/10 text-purple-500"
            )}
          >
            {result.type === "open-web" ? (
              <Globe className="h-4 w-4" />
            ) : (
              <Database className="h-4 w-4" />
            )}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{result.query}</p>
            <div className="mt-0.5 flex items-center gap-2">
              <Badge
                variant={result.type === "open-web" ? "info" : "default"}
              >
                {result.type === "open-web" ? "Open Web" : "Knowledge Base"}
              </Badge>
              {result.success ? (
                <span className="flex items-center gap-1 text-xs text-green-500">
                  <CheckCircle2 className="h-3 w-3" /> Success
                </span>
              ) : (
                <span className="flex items-center gap-1 text-xs text-red-500">
                  <XCircle className="h-3 w-3" /> Failed
                </span>
              )}
            </div>
          </div>
        </div>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
            open && "rotate-180"
          )}
        />
      </button>

      {open && (
        <CardContent className="border-t border-border pt-4">
          {result.success ? (
            <div className="prose prose-sm dark:prose-invert max-w-none break-words">
              <Markdown content={result.content} />
            </div>
          ) : (
            <p className="text-sm text-red-500">
              {result.error || "An error occurred while executing this task."}
            </p>
          )}
        </CardContent>
      )}
    </Card>
  );
}
