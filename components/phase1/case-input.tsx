"use client";

import { useState } from "react";
import { Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea, Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ResourceSelector } from "@/components/resource-selector";
import { RESOURCE_CATALOG } from "@/lib/resources";

export interface CaseInputData {
  caseSummary: string;
  investigationGoal: string;
  selectedResources: string[];
}

export function CaseInput({
  initial,
  onGenerate,
  loading,
}: {
  initial: CaseInputData;
  onGenerate: (data: CaseInputData) => void;
  loading: boolean;
}) {
  const [caseSummary, setCaseSummary] = useState(initial.caseSummary);
  const [investigationGoal, setInvestigationGoal] = useState(
    initial.investigationGoal
  );
  const [selectedResources, setSelectedResources] = useState<string[]>(
    initial.selectedResources.length
      ? initial.selectedResources
      : RESOURCE_CATALOG.map((r) => r.id)
  );

  const canSubmit =
    caseSummary.trim().length > 0 && selectedResources.length > 0 && !loading;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          Case Briefing
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-1.5">
          <label className="text-sm font-medium">Case Summary</label>
          <Textarea
            placeholder="Describe the case: subjects, entities, known facts, timeline, suspected offenses..."
            className="min-h-32"
            value={caseSummary}
            onChange={(e) => setCaseSummary(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium">Investigation Goal</label>
          <Textarea
            placeholder="Primary objective (e.g., identify suspects, trace financial flows, verify alibis...)"
            className="min-h-20"
            value={investigationGoal}
            onChange={(e) => setInvestigationGoal(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Search Resources</label>
          <ResourceSelector
            selected={selectedResources}
            onChange={setSelectedResources}
          />
        </div>

        <Button
          className="w-full"
          disabled={!canSubmit}
          onClick={() =>
            onGenerate({ caseSummary, investigationGoal, selectedResources })
          }
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Generating plan...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" /> Generate Investigation Plan
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
