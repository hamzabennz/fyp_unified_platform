"use client";

import { useState } from "react";
import {
  Calendar,
  MapPin,
  Users,
  FileText,
  Loader2,
  Send,
  Quote,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ReviewableEvent } from "@/lib/types";
import { cn } from "@/lib/utils";

export function EventReview({
  events,
  onSubmit,
  submitting,
}: {
  events: ReviewableEvent[];
  onSubmit: (selectedIds: number[]) => void;
  submitting: boolean;
}) {
  const [selected, setSelected] = useState<Set<number>>(
    new Set(events.filter((e) => e.selected).map((e) => e.id))
  );

  const toggle = (id: number) =>
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const selectAll = () => setSelected(new Set(events.map((e) => e.id)));
  const selectNone = () => setSelected(new Set());

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>Human Review Gate</CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant="info">{selected.size} selected</Badge>
            <Button size="sm" variant="ghost" onClick={selectAll}>
              All
            </Button>
            <Button size="sm" variant="ghost" onClick={selectNone}>
              None
            </Button>
          </div>
        </div>
        <p className="mt-1.5 text-sm text-muted-foreground">
          The analyst approves which extracted events proceed to graph
          construction and analysis. Discard false positives.
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        {events.map((event) => {
          const isSelected = selected.has(event.id);
          return (
            <div
              key={event.id}
              className={cn(
                "rounded-lg border p-4 transition-all",
                isSelected
                  ? "border-primary/40 bg-primary/5"
                  : "border-border bg-muted/20 opacity-70"
              )}
            >
              <div className="flex items-start gap-3 w-full max-w-full overflow-hidden">
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => toggle(event.id)}
                  className="mt-1 h-4 w-4 shrink-0 accent-[hsl(var(--primary))]"
                />
                <div className="flex-1 min-w-0 space-y-2 max-w-full overflow-hidden">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="default" className="shrink-0">{event.type}</Badge>
                    {event.confidence_score && (
                      <Badge variant="outline" className="shrink-0">
                        confidence: {event.confidence_score}
                      </Badge>
                    )}
                    <span className="text-xs text-muted-foreground break-words max-w-full">
                      {event.source_file}
                    </span>
                  </div>

                  {event.narrative && (
                    <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">{event.narrative}</p>
                  )}

                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    {event.date_time && (
                      <span className="flex items-center gap-1 break-words">
                        <Calendar className="h-3 w-3 shrink-0" /> {event.date_time}
                      </span>
                    )}
                    {event.location && (
                      <span className="flex items-center gap-1 break-words">
                        <MapPin className="h-3 w-3 shrink-0" /> {event.location}
                      </span>
                    )}
                    {event.parties?.length > 0 && (
                      <span className="flex items-center gap-1 break-words">
                        <Users className="h-3 w-3 shrink-0" />{" "}
                        {event.parties.join(", ")}
                      </span>
                    )}
                  </div>

                  {event.snippet && (
                    <div className="flex items-start gap-2 rounded-md bg-muted/50 p-2 text-xs italic text-muted-foreground break-words whitespace-pre-wrap overflow-hidden">
                      <Quote className="mt-0.5 h-3 w-3 shrink-0" />
                      <span>{event.snippet}</span>
                    </div>
                  )}

                  {event.justification && (
                    <p className="text-xs text-muted-foreground break-words whitespace-pre-wrap">
                      <span className="font-medium">Justification:</span>{" "}
                      {event.justification}
                    </p>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        <div className="border-t border-border pt-4">
          {selected.size === 0 && (
            <p className="mb-2 text-center text-xs text-amber-500">
              Select at least one event to continue.
            </p>
          )}
          <Button
            className="w-full"
            disabled={submitting || selected.size === 0}
            onClick={() => onSubmit(Array.from(selected))}
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Submitting...
              </>
            ) : (
              <>
                <Send className="h-4 w-4" /> Approve {selected.size} Event
                {selected.size !== 1 ? "s" : ""} &amp; Continue
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
