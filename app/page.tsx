"use client";

import { ConflictsPanel } from "@/components/conflicts-panel";
import { LeavePanel } from "@/components/leave-panel";
import { ManagePanel } from "@/components/manage-panel";
import { RosterViews } from "@/components/roster-views";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useRoster } from "@/lib/store";

export default function Home() {
  const { data, month, setMonth, regenerate, reset, conflicts } = useRoster();
  const errors = conflicts.filter((c) => c.severity === "error").length;
  const warnings = conflicts.length - errors;

  return (
    <main className="mx-auto max-w-[1400px] space-y-6 p-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Roster Manager</h1>
          <p className="text-sm text-muted-foreground">
            {data.employees.length} employees · {data.brands.length} brands · {data.processes.length} processes ·{" "}
            {data.pods.length} pods
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="month"
            value={month}
            onChange={(e) => e.target.value && setMonth(e.target.value)}
            className="h-9 rounded-md border bg-background px-3 text-sm"
          />
          <Button onClick={regenerate}>Generate roster</Button>
          <Button variant="outline" onClick={reset}>
            Reset data
          </Button>
        </div>
      </header>

      <div className="flex gap-2">
        <Badge variant={errors ? "destructive" : "secondary"}>{errors} errors</Badge>
        <Badge variant="outline">{warnings} warnings</Badge>
      </div>

      <RosterViews />
      <ConflictsPanel />
      <LeavePanel />
      <ManagePanel />
    </main>
  );
}
