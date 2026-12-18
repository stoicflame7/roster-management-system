"use client";
import MetricCard, { type Point } from "@/components/metric-card";
import { useRoster } from "@/lib/store";

export function KpiCards() {
  const { roster, conflicts } = useRoster();
  const rows = Object.values(roster);
  const dates = Object.keys(rows[0] ?? {}).sort();
  const series = (test: (s: string) => boolean): Point[] =>
    dates.map((d) => ({
      label: d,
      value: rows.filter((r) => test(r[d])).length,
    }));
  const working = series((s) => s === "WORK");
  const away = series((s) => s === "LEAVE" || s === "COMPOFF");
  const errors = conflicts.filter((c) => c.severity === "error").length;
  const warnings = conflicts.length - errors;
  const avgWorking = working.length
    ? Math.round(working.reduce((a, b) => a + b.value, 0) / working.length)
    : 0;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <MetricCard title="Staff working per day" value={avgWorking} sub="monthly average" data={working} tone="emerald" />
      <MetricCard title="On leave or comp-off" value={away.reduce((a, b) => a + b.value, 0)} sub="total person-days" data={away} tone="amber" />
      <div className="flex flex-col justify-between rounded-2xl border bg-card p-5 shadow-sm">
        <div className="text-sm font-medium text-muted-foreground">Coverage errors</div>
        <div className={`text-5xl font-semibold tabular-nums ${errors ? "text-rose-500" : "text-emerald-500"}`}>{errors}</div>
        <div className="text-xs text-muted-foreground">{errors ? "Fix before publishing" : "Ready to publish"}</div>
      </div>
      <div className="flex flex-col justify-between rounded-2xl border bg-card p-5 shadow-sm">
        <div className="text-sm font-medium text-muted-foreground">Warnings</div>
        <div className={`text-5xl font-semibold tabular-nums ${warnings ? "text-amber-500" : "text-emerald-500"}`}>{warnings}</div>
        <div className="text-xs text-muted-foreground">Weekly-off and streak checks</div>
      </div>
    </div>
  );
}
