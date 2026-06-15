"use client";

import { useState } from "react";
import {
  Globe,
  Database,
  Trash2,
  Plus,
  Play,
  Loader2,
  Pencil,
  Check,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/input";
import { PlannerTask, SearchType } from "@/lib/types";
import { cn } from "@/lib/utils";

export function TaskApproval({
  tasks,
  onChange,
  onExecute,
  executing,
  progress,
  readOnly,
}: {
  tasks: PlannerTask[];
  onChange: (tasks: PlannerTask[]) => void;
  onExecute: () => void;
  executing: boolean;
  progress: { done: number; total: number } | null;
  readOnly?: boolean;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  const update = (id: string, patch: Partial<PlannerTask>) =>
    onChange(tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)));

  const remove = (id: string) => onChange(tasks.filter((t) => t.id !== id));

  const addTask = () => {
    const newTask: PlannerTask = {
      id: `custom-${crypto.randomUUID().slice(0, 8)}`,
      category: "Custom",
      text: "",
      type: "open-web",
      approved: true,
    };
    onChange([...tasks, newTask]);
    setEditingId(newTask.id);
    setDraft("");
  };

  const startEdit = (task: PlannerTask) => {
    setEditingId(task.id);
    setDraft(task.text);
  };

  const saveEdit = (id: string) => {
    update(id, { text: draft });
    setEditingId(null);
  };

  const approvedCount = tasks.filter((t) => t.approved).length;

  // Group by category
  const grouped = tasks.reduce<Record<string, PlannerTask[]>>((acc, t) => {
    (acc[t.category] ??= []).push(t);
    return acc;
  }, {});

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Review Investigation Tasks</CardTitle>
          <Badge variant="info">{approvedCount} approved</Badge>
        </div>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Approve, edit, or add search tasks. Choose whether each runs against
          the open web or the internal knowledge base.
        </p>
      </CardHeader>
      <CardContent className="space-y-5">
        {Object.entries(grouped).map(([category, items]) => (
          <div key={category} className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {category}
            </h4>
            {items.map((task) => (
              <div
                key={task.id}
                className={cn(
                  "rounded-lg border p-3 transition-all",
                  task.approved
                    ? "border-border bg-card"
                    : "border-border/50 bg-muted/30 opacity-60"
                )}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={task.approved}
                    disabled={readOnly}
                    onChange={(e) =>
                      update(task.id, { approved: e.target.checked })
                    }
                    className="mt-1 h-4 w-4 accent-[hsl(var(--primary))]"
                  />
                  <div className="flex-1 min-w-0">
                    {editingId === task.id ? (
                      <div className="flex items-center gap-2">
                        <Textarea
                          autoFocus
                          value={draft}
                          onChange={(e) => setDraft(e.target.value)}
                          className="min-h-16 text-sm"
                        />
                        <div className="flex flex-col gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => saveEdit(task.id)}
                          >
                            <Check className="h-4 w-4 text-green-500" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => setEditingId(null)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="text-sm leading-relaxed">
                        {task.text ? (
                          (() => {
                            const match = task.text.match(/^(.*?)\s*\(Reason:\s*(.*?)\)$/i);
                            if (match) {
                              return (
                                <>
                                  <p className="font-medium">{match[1]}</p>
                                  <div className="mt-1.5 inline-block rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground">
                                    <span className="font-semibold text-foreground/70">Reason:</span> {match[2]}
                                  </div>
                                </>
                              );
                            }
                            return <p>{task.text}</p>;
                          })()
                        ) : (
                          <span className="italic text-muted-foreground">
                            Empty task — click edit to add a query
                          </span>
                        )}
                      </div>
                    )}

                    {!readOnly ? (
                      <div className="mt-2 flex items-center gap-2">
                        <TypeToggle
                          value={task.type}
                          onChange={(type) => update(task.id, { type })}
                        />
                        {editingId !== task.id && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => startEdit(task)}
                          >
                            <Pencil className="h-3 w-3" /> Edit
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => remove(task.id)}
                        >
                          <Trash2 className="h-3 w-3 text-muted-foreground" />
                        </Button>
                      </div>
                    ) : (
                      <div className="mt-2">
                        <Badge variant="outline" className="text-[10px] uppercase">
                          {task.type === "open-web" ? "Open Web Search" : "Knowledge Base (RAG)"}
                        </Badge>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ))}

        {!readOnly && (
          <Button variant="outline" className="w-full" onClick={addTask}>
            <Plus className="h-4 w-4" /> Add Custom Task
          </Button>
        )}

        {!readOnly && (
          <div className="border-t border-border pt-4">
            {executing && progress && (
              <p className="mb-2 text-center text-sm text-muted-foreground">
                Executing {progress.done} / {progress.total} tasks...
              </p>
            )}
            <Button
              className="w-full"
              disabled={approvedCount === 0 || executing}
              onClick={onExecute}
            >
              {executing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Running searches...
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" /> Execute {approvedCount} Search
                  {approvedCount !== 1 ? "es" : ""}
                </>
              )}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function TypeToggle({
  value,
  onChange,
}: {
  value: SearchType;
  onChange: (t: SearchType) => void;
}) {
  return (
    <div className="inline-flex rounded-md border border-border text-xs">
      <button
        type="button"
        onClick={() => onChange("open-web")}
        className={cn(
          "flex items-center gap-1 rounded-l-md px-2 py-1 transition-colors",
          value === "open-web"
            ? "bg-primary text-primary-foreground"
            : "text-muted-foreground hover:bg-muted"
        )}
      >
        <Globe className="h-3 w-3" /> Web
      </button>
      <button
        type="button"
        onClick={() => onChange("knowledge-base")}
        className={cn(
          "flex items-center gap-1 rounded-r-md px-2 py-1 transition-colors",
          value === "knowledge-base"
            ? "bg-primary text-primary-foreground"
            : "text-muted-foreground hover:bg-muted"
        )}
      >
        <Database className="h-3 w-3" /> KB
      </button>
    </div>
  );
}
