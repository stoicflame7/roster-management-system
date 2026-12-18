"use client";

import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { applyLeaves, monthDates, validateRoster } from "@/lib/engine";
import { useRoster } from "@/lib/store";
import type { Leave } from "@/lib/types";

export function LeavePanel() {
  const { data, month, roster, conflicts, updateData } = useRoster();
  const dates = useMemo(() => monthDates(month), [month]);
  const [employeeId, setEmployeeId] = useState("");
  const [date, setDate] = useState("");
  const [type, setType] = useState<Leave["type"]>("LEAVE");

  const nameOf = (id: string) => data.employees.find((e) => e.id === id)?.name ?? id;
  const errorsNow = conflicts.filter((c) => c.severity === "error").length;

  // what would adding this leave do? (checked before it is added)
  const impact = useMemo(() => {
    if (!employeeId || !date || !date.startsWith(month)) return null;
    const next = { ...data, leaves: [...data.leaves, { id: "preview", employeeId, date, type }] };
    const errors = validateRoster(next, applyLeaves(next, roster), month).filter((c) => c.severity === "error");
    return Math.max(0, errors.length - errorsNow);
  }, [employeeId, date, type, data, roster, month, errorsNow]);

  const monthLeaves = data.leaves.filter((l) => l.date.startsWith(month));

  const add = () => {
    if (!employeeId || !date) return;
    updateData((d) => ({ ...d, leaves: [...d.leaves, { id: `l${Date.now()}`, employeeId, date, type }] }));
    setDate("");
  };

  return (
    <section className="space-y-3">
      <h2 className="text-sm font-medium">Leave and comp-offs</h2>
      <div className="flex flex-wrap items-end gap-2 rounded-lg border p-3">
        <select
          value={employeeId}
          onChange={(e) => setEmployeeId(e.target.value)}
          className="h-9 rounded-md border bg-background px-3 text-sm"
          aria-label="Employee"
        >
          <option value="">Choose employee</option>
          {data.employees.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name} ({e.podId.toUpperCase()}, {e.role})
            </option>
          ))}
        </select>
        <input
          type="date"
          value={date}
          min={dates[0]}
          max={dates[dates.length - 1]}
          onChange={(e) => setDate(e.target.value)}
          className="h-9 rounded-md border bg-background px-3 text-sm"
          aria-label="Date"
        />
        <select
          value={type}
          onChange={(e) => setType(e.target.value as Leave["type"])}
          className="h-9 rounded-md border bg-background px-3 text-sm"
          aria-label="Type"
        >
          <option value="LEAVE">Leave</option>
          <option value="COMPOFF">Comp-off</option>
        </select>
        <Button onClick={add} disabled={!employeeId || !date}>
          Add
        </Button>
        {impact !== null && (
          <span className={`text-sm ${impact > 0 ? "text-rose-600" : "text-muted-foreground"}`}>
            {impact > 0
              ? `This will create ${impact} new coverage error${impact > 1 ? "s" : ""}.`
              : "No new coverage errors."}
          </span>
        )}
      </div>

      <div className="rounded-lg border">
        {monthLeaves.length === 0 ? (
          <p className="p-3 text-sm text-muted-foreground">No leave or comp-offs this month.</p>
        ) : (
          monthLeaves
            .slice()
            .sort((a, b) => a.date.localeCompare(b.date))
            .map((l) => (
              <div key={l.id} className="flex items-center justify-between border-b p-2 text-sm last:border-b-0">
                <span>
                  {nameOf(l.employeeId)} · {l.date}
                </span>
                <span className="flex items-center gap-2">
                  <Badge variant="outline">{l.type === "LEAVE" ? "Leave" : "Comp-off"}</Badge>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => updateData((d) => ({ ...d, leaves: d.leaves.filter((x) => x.id !== l.id) }))}
                  >
                    Remove
                  </Button>
                </span>
              </div>
            ))
        )}
      </div>
    </section>
  );
}
