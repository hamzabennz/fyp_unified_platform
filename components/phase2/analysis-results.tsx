"use client";

import { useState } from "react";
import {
  Download,
  ExternalLink,
  Network,
  FileJson,
  FileSpreadsheet,
  Map,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { JobRecord } from "@/lib/types";
import { artifactUrl, mindmapUrl } from "@/lib/services/events";

interface ArtifactMeta {
  match: (name: string) => boolean;
  label: string;
  icon: React.ReactNode;
  primary?: boolean;
}

const ARTIFACT_TYPES: ArtifactMeta[] = [
  {
    match: (n) => n.includes("mindmap") && n.endsWith(".html"),
    label: "Interactive Mindmap",
    icon: <Map className="h-4 w-4" />,
    primary: true,
  },
  {
    match: (n) => n.includes("findings"),
    label: "Findings (JSON)",
    icon: <FileJson className="h-4 w-4" />,
  },
  {
    match: (n) => n.includes("EVENTS") && n.endsWith(".json"),
    label: "Events (JSON)",
    icon: <FileJson className="h-4 w-4" />,
  },
  {
    match: (n) => n.endsWith(".csv"),
    label: "CSV Data",
    icon: <FileSpreadsheet className="h-4 w-4" />,
  },
];

function classify(name: string): ArtifactMeta {
  return (
    ARTIFACT_TYPES.find((t) => t.match(name.toLowerCase())) ?? {
      match: () => false,
      label: name,
      icon: <Download className="h-4 w-4" />,
    }
  );
}

export function AnalysisResults({ job }: { job: JobRecord }) {
  const [artifactsOpen, setArtifactsOpen] = useState(false);
  const available = job.artifacts.filter((a) => a.exists);
  const mindmap = available.find((a) =>
    a.name.toLowerCase().includes("mindmap")
  );

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="flex items-center gap-3 p-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-500/10 text-green-500">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div>
            <p className="font-medium">Analysis Complete</p>
            <p className="text-sm text-muted-foreground">
              Concepts induction and findings synthesis finished.
            </p>
          </div>
        </CardContent>
      </Card>

      {mindmap && (
        <Card className="border-primary/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Network className="h-5 w-5 text-primary" />
              Evidence Mindmap
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              An interactive, offline-shareable visualization of events and concepts.
            </p>
            <div className="flex gap-2">
              <a
                href={mindmapUrl(job.job_id)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button>
                  <ExternalLink className="h-4 w-4" /> Open Mindmap
                </Button>
              </a>
              <a href={mindmapUrl(job.job_id)} download="evidence_mindmap.html">
                <Button variant="outline">
                  <Download className="h-4 w-4" /> Download
                </Button>
              </a>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader
          className="cursor-pointer select-none flex flex-row items-center justify-between"
          onClick={() => setArtifactsOpen(!artifactsOpen)}
        >
          <CardTitle>Artifacts</CardTitle>
          {artifactsOpen ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
        </CardHeader>
        {artifactsOpen && (
          <CardContent className="space-y-2">
            {available.length === 0 && (
              <p className="text-sm text-muted-foreground">
                No artifacts available yet.
              </p>
            )}
            {available.map((artifact) => {
              const meta = classify(artifact.name);
              return (
                <div
                  key={artifact.name}
                  className="flex items-center justify-between rounded-lg border border-border px-3 py-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-muted-foreground">{meta.icon}</span>
                    <span className="truncate text-sm">{artifact.name}</span>
                    {meta.primary && <Badge variant="success">primary</Badge>}
                  </div>
                  <a
                    href={artifactUrl(job.job_id, artifact.path)}
                    download
                    className="shrink-0"
                  >
                    <Button variant="ghost" size="sm">
                      <Download className="h-4 w-4" />
                    </Button>
                  </a>
                </div>
              );
            })}
          </CardContent>
        )}
      </Card>
    </div>
  );
}
