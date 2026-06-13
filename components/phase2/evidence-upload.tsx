"use client";

import { useRef, useState } from "react";
import { Upload, FileText, X, Loader2, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function EvidenceUpload({
  onStart,
  starting,
}: {
  onStart: (files: File[]) => void;
  starting: boolean;
}) {
  const [files, setFiles] = useState<File[]>([]);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const addFiles = (incoming: FileList | null) => {
    if (!incoming) return;
    const txt = Array.from(incoming).filter((f) =>
      f.name.toLowerCase().endsWith(".txt")
    );
    setFiles((prev) => {
      const names = new Set(prev.map((f) => f.name));
      return [...prev, ...txt.filter((f) => !names.has(f.name))];
    });
  };

  const remove = (name: string) =>
    setFiles((prev) => prev.filter((f) => f.name !== name));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Upload className="h-5 w-5 text-primary" />
          Upload Evidence
        </CardTitle>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Upload raw text evidence files (.txt) — emails, logs, transcripts,
          documents. The pipeline will extract structured forensic events.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            addFiles(e.dataTransfer.files);
          }}
          onClick={() => inputRef.current?.click()}
          className={cn(
            "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed py-12 transition-colors",
            dragging
              ? "border-primary bg-primary/5"
              : "border-border hover:border-primary/40 hover:bg-muted/30"
          )}
        >
          <Upload className="h-8 w-8 text-muted-foreground" />
          <p className="text-sm font-medium">
            Drop .txt files here or click to browse
          </p>
          <p className="text-xs text-muted-foreground">
            Only plain-text evidence files are supported
          </p>
          <input
            ref={inputRef}
            type="file"
            accept=".txt"
            multiple
            hidden
            onChange={(e) => addFiles(e.target.files)}
          />
        </div>

        {files.length > 0 && (
          <div className="space-y-2">
            {files.map((file) => (
              <div
                key={file.name}
                className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3 py-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <span className="truncate text-sm">{file.name}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {(file.size / 1024).toFixed(1)} KB
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => remove(file.name)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        <Button
          className="w-full"
          disabled={files.length === 0 || starting}
          onClick={() => onStart(files)}
        >
          {starting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Starting pipeline...
            </>
          ) : (
            <>
              <Play className="h-4 w-4" /> Start Event Extraction (
              {files.length} file{files.length !== 1 ? "s" : ""})
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
