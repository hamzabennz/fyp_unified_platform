"use client";

import { Check, Globe, Database } from "lucide-react";
import { cn } from "@/lib/utils";
import { RESOURCE_CATALOG } from "@/lib/resources";

export function ResourceSelector({
  selected,
  onChange,
}: {
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  const toggle = (id: string) => {
    onChange(
      selected.includes(id)
        ? selected.filter((s) => s !== id)
        : [...selected, id]
    );
  };

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {RESOURCE_CATALOG.map((res) => {
        const isSelected = selected.includes(res.id);
        return (
          <button
            key={res.id}
            type="button"
            onClick={() => toggle(res.id)}
            className={cn(
              "flex items-start gap-3 rounded-lg border p-4 text-left transition-all",
              isSelected
                ? "border-primary bg-primary/5"
                : "border-border hover:border-primary/40 hover:bg-muted/50"
            )}
          >
            <div
              className={cn(
                "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                isSelected
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground"
              )}
            >
              {res.type === "open-web" ? (
                <Globe className="h-4 w-4" />
              ) : (
                <Database className="h-4 w-4" />
              )}
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <span className="font-medium text-sm">{res.name}</span>
                {isSelected && (
                  <Check className="h-4 w-4 text-primary" />
                )}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {res.description}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
}
