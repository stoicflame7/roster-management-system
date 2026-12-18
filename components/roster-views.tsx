"use client";

import { useMemo, useState } from "react";
import { CoverageStrip } from "@/components/coverage-strip";
import { RosterGrid } from "@/components/roster-grid";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useRoster } from "@/lib/store";
import type { AppData } from "@/lib/types";

type View = "company" | "pod" | "brand" | "process" | "employee";
type Option = { id: string; label: string };

const optionsFor = (data: AppData, view: View): Option[] => {
  const brandName = new Map(data.brands.map((b) => [b.id, b.name]));
  if (view === "pod") return data.pods.map((p) => ({ id: p.id, label: p.name }));
  if (view === "brand") return data.brands.map((b) => ({ id: b.id, label: b.name }));
  if (view === "process") {
    return data.processes.map((p) => ({ id: p.id, label: `${brandName.get(p.brandId)} ${p.name}` }));
  }
  if (view === "employee") {
    return data.employees.map((e) => ({ id: e.id, label: `${e.name} (${e.podId.toUpperCase()}, ${e.role})` }));
  }
  return [];
};

export function RosterViews() {
  const { data, roster } = useRoster();
  const [view, setView] = useState<View>("company");
  const [target, setTarget] = useState("");
  const [query, setQuery] = useState("");

  const options = useMemo(() => optionsFor(data, view), [data, view]);

  const changeView = (v: View) => {
    setView(v);
    setTarget(optionsFor(data, v)[0]?.id ?? "");
  };

  const employees = useMemo(() => {
    const assignedTo = (pids: string[]) =>
      new Set(data.assignments.filter((a) => pids.includes(a.processId)).map((a) => a.employeeId));
    let list = data.employees;
    if (view === "pod") list = list.filter((e) => e.podId === target);
    if (view === "brand") {
      const ids = assignedTo(data.processes.filter((p) => p.brandId === target).map((p) => p.id));
      list = list.filter((e) => ids.has(e.id));
    }
    if (view === "process") {
      const ids = assignedTo([target]);
      list = list.filter((e) => ids.has(e.id));
    }
    if (view === "employee") list = list.filter((e) => e.id === target);
    const q = query.trim().toLowerCase();
    return q ? list.filter((e) => e.name.toLowerCase().includes(q)) : list;
  }, [data, view, target, query]);

  const processIds = useMemo(() => {
    if (view === "pod") {
      const brands = new Set(data.brands.filter((b) => b.podId === target).map((b) => b.id));
      return data.processes.filter((p) => brands.has(p.brandId)).map((p) => p.id);
    }
    if (view === "brand") return data.processes.filter((p) => p.brandId === target).map((p) => p.id);
    if (view === "process") return [target];
    if (view === "employee") return data.assignments.filter((a) => a.employeeId === target).map((a) => a.processId);
    return [];
  }, [data, view, target]);

  const employeeInfo = useMemo(() => {
    if (view !== "employee") return null;
    const counts: Record<string, number> = {};
    for (const s of Object.values(roster[target] ?? {})) counts[s] = (counts[s] ?? 0) + 1;
    const brandName = new Map(data.brands.map((b) => [b.id, b.name]));
    const procById = new Map(data.processes.map((p) => [p.id, p]));
    const assigned = data.assignments
      .filter((a) => a.employeeId === target)
      .map((a) => {
        const p = procById.get(a.processId);
        return p ? `${brandName.get(p.brandId)} ${p.name} (${a.role})` : a.processId;
      });
    return { counts, assigned };
  }, [view, target, roster, data]);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Tabs value={view} onValueChange={(v) => changeView(String(v) as View)}>
          <TabsList>
            <TabsTrigger value="company">Company</TabsTrigger>
            <TabsTrigger value="pod">Pod</TabsTrigger>
            <TabsTrigger value="brand">Brand</TabsTrigger>
            <TabsTrigger value="process">Process</TabsTrigger>
            <TabsTrigger value="employee">Employee</TabsTrigger>
          </TabsList>
        </Tabs>
        {view !== "company" && (
          <select
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            className="h-9 max-w-[260px] rounded-md border bg-background px-3 text-sm"
            aria-label={`Choose ${view}`}
          >
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        )}
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search employee name"
          className="h-9 w-52"
        />
        <span className="text-xs text-muted-foreground">{employees.length} employees shown</span>
      </div>

      {employeeInfo && (
        <div className="space-y-2 rounded-lg border p-3 text-sm">
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary">Working days: {employeeInfo.counts.WORK ?? 0}</Badge>
            <Badge variant="outline">Weekly offs: {employeeInfo.counts.WEEKLY_OFF ?? 0}</Badge>
            <Badge variant="outline">Public holidays: {employeeInfo.counts.HOLIDAY ?? 0}</Badge>
            <Badge variant="outline">Leave: {employeeInfo.counts.LEAVE ?? 0}</Badge>
            <Badge variant="outline">Comp-off: {employeeInfo.counts.COMPOFF ?? 0}</Badge>
          </div>
          <p className="text-muted-foreground">
            Assigned to: {employeeInfo.assigned.length ? employeeInfo.assigned.join(", ") : "no processes"}
          </p>
        </div>
      )}

      <RosterGrid employees={employees} />
      <CoverageStrip processIds={processIds} />
    </section>
  );
}
