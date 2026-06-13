"use client";

import { useEffect, useRef, useState } from "react";
import { Terminal, ChevronDown } from "lucide-react";
import { Card } from "@/components/ui/card";
import { fetchLogs } from "@/lib/services/events";
import { cn } from "@/lib/utils";

export function JobLogs({
  jobId,
  active,
}: {
  jobId: string;
  active: boolean;
}) {
  const [logs, setLogs] = useState("");
  const [open, setOpen] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const text = await fetchLogs(jobId);
      if (!cancelled) setLogs(text);
    };
    load();
    if (!active) return;
    const interval = setInterval(load, 2500);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [jobId, active]);

  useEffect(() => {
    if (open) bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs, open]);

  return (
    <Card className="overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between px-4 py-3 text-left"
      >
        <span className="flex items-center gap-2 text-sm font-medium">
          <Terminal className="h-4 w-4 text-primary" /> Pipeline Logs
        </span>
        <ChevronDown
          className={cn(
            "h-4 w-4 text-muted-foreground transition-transform",
            open && "rotate-180"
          )}
        />
      </button>
      {open && (
        <div className="max-h-64 overflow-y-auto border-t border-border bg-black/90 p-4 font-mono text-xs text-green-400">
          {logs ? (
            <pre className="whitespace-pre-wrap break-words">{logs}</pre>
          ) : (
            <span className="text-muted-foreground">No logs yet…</span>
          )}
          <div ref={bottomRef} />
        </div>
      )}
    </Card>
  );
}
