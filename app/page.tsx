"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  FolderOpen,
  Trash2,
  ArrowRight,
  Search,
  FileSearch,
  Clock,
} from "lucide-react";
import { TopNav } from "@/components/top-nav";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  listDossiers,
  createDossier,
  deleteDossier,
} from "@/lib/case-store";
import { CaseDossier } from "@/lib/types";
import { cn, timeAgo } from "@/lib/utils";
import { ServiceStatusBar } from "@/components/service-status-bar";

const PHASE_META: Record<
  string,
  { label: string; variant: "default" | "info" | "warning" | "success" }
> = {
  planning: { label: "Planning", variant: "default" },
  search: { label: "Searching", variant: "info" },
  evidence: { label: "Evidence Analysis", variant: "warning" },
  complete: { label: "Complete", variant: "success" },
};

export default function DashboardPage() {
  const router = useRouter();
  const [dossiers, setDossiers] = useState<CaseDossier[]>([]);
  const [showNew, setShowNew] = useState(false);
  const [newName, setNewName] = useState("");

  useEffect(() => {
    setDossiers(listDossiers());
  }, []);

  const refresh = () => setDossiers(listDossiers());

  const handleCreate = () => {
    const name = newName.trim() || `Case ${dossiers.length + 1}`;
    const dossier = createDossier(name);
    router.push(`/case/${dossier.id}`);
  };

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (confirm("Delete this case dossier permanently?")) {
      deleteDossier(id);
      refresh();
    }
  };

  return (
    <div className="min-h-screen">
      <TopNav
        right={
          <Button size="sm" onClick={() => setShowNew(true)}>
            <Plus className="h-4 w-4" /> New Case
          </Button>
        }
      />

      <main className="mx-auto max-w-6xl px-4 py-10 md:px-6">
        {/* Hero */}
        <div className="mb-10 animate-slide-up">
          <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
            Case Dossiers
          </h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            Each dossier is a self-contained investigation workspace. Run the
            full pipeline in order: plan OSINT tasks, search internal &amp; open
            sources, then extract and visualize forensic events from evidence.
          </p>
        </div>

        {/* Service status */}
        <div className="mb-8">
          <ServiceStatusBar />
        </div>

        {/* Pipeline summary cards */}
        <div className="mb-10 grid gap-4 md:grid-cols-3">
          <FeatureCard
            icon={<Search className="h-5 w-5" />}
            title="1 · Plan & Search"
            desc="Generate resource-aware OSINT tasks, then search the knowledge base (RAG) and open web (Deep Research)."
          />
          <FeatureCard
            icon={<FileSearch className="h-5 w-5" />}
            title="2 · Extract Events"
            desc="Upload evidence files, extract forensic events with LLMs, and review them in a human-in-the-loop gate."
          />
          <FeatureCard
            icon={<ArrowRight className="h-5 w-5" />}
            title="3 · Visualize"
            desc="Build a Neo4j knowledge graph, run LLooM scoring, detect contradictions, and generate an interactive mindmap."
          />
        </div>

        {/* New case inline form */}
        {showNew && (
          <Card className="mb-6 animate-slide-up">
            <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
              <Input
                autoFocus
                placeholder="Case name (e.g., Operation Nightfall)"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleCreate()}
              />
              <div className="flex gap-2">
                <Button onClick={handleCreate}>Create</Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setShowNew(false);
                    setNewName("");
                  }}
                >
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Dossier list */}
        {dossiers.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center gap-4 py-16 text-center">
              <FolderOpen className="h-12 w-12 text-muted-foreground" />
              <div>
                <p className="font-medium">No case dossiers yet</p>
                <p className="text-sm text-muted-foreground">
                  Create your first case to begin an investigation.
                </p>
              </div>
              <Button onClick={() => setShowNew(true)}>
                <Plus className="h-4 w-4" /> New Case
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-3">
            {dossiers.map((d) => {
              const meta = PHASE_META[d.phase] ?? PHASE_META.planning;
              return (
                <Card
                  key={d.id}
                  onClick={() => router.push(`/case/${d.id}`)}
                  className="cursor-pointer transition-all hover:border-primary/40 hover:shadow-md"
                >
                  <CardContent className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-4">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <FolderOpen className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-medium">{d.name}</p>
                        <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          {timeAgo(d.updatedAt)}
                          <span>·</span>
                          <span>
                            {d.phase1.tasks.length} tasks
                          </span>
                          <span>·</span>
                          <span>{d.phase2.events.length} events</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant={meta.variant}>{meta.label}</Badge>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={(e) => handleDelete(e, d.id)}
                        aria-label="Delete case"
                      >
                        <Trash2 className="h-4 w-4 text-muted-foreground" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  desc,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
}) {
  return (
    <Card className={cn("transition-all hover:border-primary/30")}>
      <CardContent className="p-5">
        <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
          {icon}
        </div>
        <h3 className="mb-1 font-semibold">{title}</h3>
        <p className="text-sm text-muted-foreground">{desc}</p>
      </CardContent>
    </Card>
  );
}
