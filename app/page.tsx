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
import { Input } from "@/components/ui/input";
import { cn, timeAgo } from "@/lib/utils";
import { ServiceStatusBar } from "@/components/service-status-bar";
import { getWorkspaces, createWorkspace, deleteWorkspace } from "./actions/workspace";

type WorkspaceType = Awaited<ReturnType<typeof getWorkspaces>>[0];

export default function DashboardPage() {
  const router = useRouter();
  const [workspaces, setWorkspaces] = useState<WorkspaceType[]>([]);
  const [showNew, setShowNew] = useState(false);
  const [newName, setNewName] = useState("");
  const [newSummary, setNewSummary] = useState("");
  const [newGoal, setNewGoal] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchWorkspaces = async () => {
    setLoading(true);
    const data = await getWorkspaces();
    setWorkspaces(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchWorkspaces();
  }, []);

  const handleCreate = async () => {
    const name = newName.trim() || `Case Workspace ${workspaces.length + 1}`;
    const workspace = await createWorkspace(name, newSummary.trim(), newGoal.trim());
    router.push(`/case/${workspace.id}`);
  };

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (confirm("Delete this workspace permanently?")) {
      await deleteWorkspace(id);
      fetchWorkspaces();
    }
  };

  return (
    <div className="min-h-screen">
      <TopNav
        right={
          <Button size="sm" onClick={() => setShowNew(true)}>
            <Plus className="h-4 w-4" /> New Workspace
          </Button>
        }
      />

      <main className="mx-auto max-w-6xl px-4 py-10 md:px-6">
        {/* Hero */}
        <div className="mb-10 animate-slide-up">
          <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
            Investigation Workspaces
          </h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            Each workspace is a secure, isolated environment for your case. Upload evidence,
            run AI-powered OSINT search tasks, and extract forensic timelines.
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
            title="2 · Evidence Analysis"
            desc="Upload evidence files securely to S3, extract forensic events with LLMs, and review them."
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
            <CardContent className="flex flex-col gap-4 p-4">
              <Input
                autoFocus
                placeholder="Workspace name (e.g., Operation Nightfall)"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
              <Input
                placeholder="Investigation Goal"
                value={newGoal}
                onChange={(e) => setNewGoal(e.target.value)}
              />
              <textarea
                className="flex min-h-[80px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                placeholder="Case Summary..."
                value={newSummary}
                onChange={(e) => setNewSummary(e.target.value)}
              />
              <div className="flex gap-2 justify-end">
                <Button onClick={handleCreate}>Create Workspace</Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setShowNew(false);
                    setNewName("");
                    setNewGoal("");
                    setNewSummary("");
                  }}
                >
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Workspace list */}
        {loading ? (
          <div className="py-16 text-center text-muted-foreground">Loading workspaces...</div>
        ) : workspaces.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center gap-4 py-16 text-center">
              <FolderOpen className="h-12 w-12 text-muted-foreground" />
              <div>
                <p className="font-medium">No workspaces yet</p>
                <p className="text-sm text-muted-foreground">
                  Create your first workspace to begin an investigation.
                </p>
              </div>
              <Button onClick={() => setShowNew(true)}>
                <Plus className="h-4 w-4" /> New Workspace
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-3">
            {workspaces.map((w) => (
              <Card
                key={w.id}
                onClick={() => router.push(`/case/${w.id}`)}
                className="cursor-pointer transition-all hover:border-primary/40 hover:shadow-md"
              >
                <CardContent className="flex items-center justify-between p-4">
                  <div className="flex items-center gap-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <FolderOpen className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-medium">{w.name}</p>
                      <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        {timeAgo(w.updatedAt.toString())}
                        <span>·</span>
                        <span>{w._count.evidences} files</span>
                        <span>·</span>
                        <span>{w._count.operations} operations</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={(e) => handleDelete(e, w.id)}
                      aria-label="Delete workspace"
                    >
                      <Trash2 className="h-4 w-4 text-muted-foreground" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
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
