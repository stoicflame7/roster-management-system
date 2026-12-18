"use client";

import { Badge } from "@/components/ui/badge";
import { useRoster } from "@/lib/store";

export function ConflictsPanel() {
  const { conflicts } = useRoster();

  if (conflicts.length === 0) {
    return (
      <div className="rounded-lg border p-4 text-sm">
        No conflicts. Every process has the coverage it needs on every operating day.
      </div>
    );
  }

  return (
    <div className="max-h-[50vh] space-y-2 overflow-auto rounded-lg border p-3">
      {conflicts.map((c) => (
        <div key={c.id} className="rounded-md border p-3 text-sm">
          <div className="flex items-start gap-2">
            <Badge variant={c.severity === "error" ? "destructive" : "outline"}>{c.severity}</Badge>
            <p>{c.message}</p>
          </div>
          {c.suggestions.length > 0 && (
            <ul className="mt-2 list-disc space-y-0.5 pl-9 text-xs text-muted-foreground">
              {c.suggestions.map((s, i) => (
                <li key={i}>{s.text}</li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
}
