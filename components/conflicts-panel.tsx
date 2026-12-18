"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useRoster } from "@/lib/store";

export function ConflictsPanel() {
  const { data, conflicts, moveWeeklyOff, addBackup } = useRoster();
  const [note, setNote] = useState("");
  const nameOf = (id: string) => data.employees.find((e) => e.id === id)?.name ?? id;

  return (
    <section className="space-y-2">
      <h2 className="text-sm font-medium">Conflicts ({conflicts.length})</h2>
      {note && <p className="rounded-md border bg-muted px-3 py-2 text-sm">{note}</p>}

      {conflicts.length === 0 ? (
        <div className="rounded-lg border p-4 text-sm">
          No conflicts. Every process has the coverage it needs on every operating day.
        </div>
      ) : (
        <div className="max-h-[50vh] space-y-2 overflow-auto rounded-lg border p-3">
          {conflicts.map((c) => (
            <div key={c.id} className="rounded-md border p-3 text-sm">
              <div className="flex items-start gap-2">
                <Badge variant={c.severity === "error" ? "destructive" : "outline"}>{c.severity}</Badge>
                <p>{c.message}</p>
              </div>
              {c.suggestions.length > 0 && (
                <div className="mt-2 space-y-1 pl-2 text-xs text-muted-foreground">
                  {c.suggestions.map((s, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <span>{s.text}</span>
                      {s.kind === "MOVE_WEEKLY_OFF" && c.date && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            const to = moveWeeklyOff(s.employeeId, c.date!);
                            setNote(
                              to
                                ? `Moved ${nameOf(s.employeeId)}'s weekly off from ${c.date} to ${to}.`
                                : `No safe day in that week for ${nameOf(s.employeeId)}.`,
                            );
                          }}
                        >
                          Move off
                        </Button>
                      )}
                      {s.kind === "COVER" && c.processId && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            addBackup(s.employeeId, c.processId!);
                            setNote(`${nameOf(s.employeeId)} added as a backup for this process.`);
                          }}
                        >
                          Add as backup
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
