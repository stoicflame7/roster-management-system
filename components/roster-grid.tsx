"use client";

import { useMemo } from "react";
import { monthDates, weekdayOf } from "@/lib/engine";
import { useRoster } from "@/lib/store";
import type { DayStatus, Employee } from "@/lib/types";

const STYLE: Record<DayStatus, string> = {
  WORK: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200",
  WEEKLY_OFF: "bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300",
  LEAVE: "bg-amber-200 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200",
  COMPOFF: "bg-sky-200 text-sky-900 dark:bg-sky-900/50 dark:text-sky-200",
  HOLIDAY: "bg-violet-200 text-violet-900 dark:bg-violet-900/50 dark:text-violet-200",
};

const LABEL: Record<DayStatus, string> = { WORK: "W", WEEKLY_OFF: "O", LEAVE: "L", COMPOFF: "C", HOLIDAY: "H" };
const NAME: Record<DayStatus, string> = {
  WORK: "Working",
  WEEKLY_OFF: "Weekly off",
  LEAVE: "Leave",
  COMPOFF: "Comp-off",
  HOLIDAY: "Public holiday",
};

export function RosterGrid({ employees }: { employees: Employee[] }) {
  const { data, month, roster, conflicts, setCell } = useRoster();
  const dates = useMemo(() => monthDates(month), [month]);

  // cells of people assigned to a process that has a coverage problem that day
  const flagged = useMemo(() => {
    const keys = new Set<string>();
    for (const c of conflicts) {
      if (!c.processId || !c.date) continue;
      for (const a of data.assignments) {
        if (a.processId === c.processId) keys.add(`${a.employeeId}|${c.date}`);
      }
    }
    return keys;
  }, [conflicts, data.assignments]);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
        {(Object.keys(NAME) as DayStatus[]).map((s) => (
          <span key={s} className="flex items-center gap-1.5">
            <span className={`inline-flex h-5 w-5 items-center justify-center rounded ${STYLE[s]}`}>{LABEL[s]}</span>
            {NAME[s]}
          </span>
        ))}
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-5 w-5 rounded ring-2 ring-red-500" /> Coverage problem
        </span>
        <span>Click a W or O cell to switch it.</span>
      </div>
      <div className="max-h-[70vh] overflow-auto rounded-lg border">
        <table className="min-w-full border-collapse text-xs">
          <thead className="sticky top-0 z-20 bg-background">
            <tr>
              <th className="sticky left-0 z-30 bg-background px-3 py-2 text-left font-medium">Employee</th>
              {dates.map((d) => {
                const wd = weekdayOf(d);
                return (
                  <th key={d} className={`min-w-8 px-1 py-2 text-center font-medium ${wd === 0 ? "text-rose-500" : ""}`}>
                    <div>{Number(d.slice(8))}</div>
                    <div className="text-[10px] font-normal text-muted-foreground">{"SMTWTFS"[wd]}</div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {employees.map((e) => (
              <tr key={e.id} className="border-t">
                <td className="sticky left-0 z-10 whitespace-nowrap bg-background px-3 py-1.5">
                  <span className="font-medium">{e.name}</span>
                  <span className="ml-2 text-muted-foreground">
                    {e.podId.toUpperCase()}
                    {e.role !== "agent" ? ` · ${e.role}` : ""}
                  </span>
                </td>
                {dates.map((d) => {
                  const status = roster[e.id]?.[d] ?? "WORK";
                  const editable = status === "WORK" || status === "WEEKLY_OFF";
                  return (
                    <td key={d} className="p-0.5 text-center">
                      <button
                        type="button"
                        disabled={!editable}
                        title={`${e.name}, ${d}: ${NAME[status]}`}
                        onClick={() => setCell(e.id, d, status === "WORK" ? "WEEKLY_OFF" : "WORK")}
                        className={`h-6 w-6 rounded ${STYLE[status]} ${flagged.has(`${e.id}|${d}`) ? "ring-2 ring-red-500" : ""} ${editable ? "cursor-pointer hover:opacity-75" : "cursor-default"}`}
                      >
                        {LABEL[status]}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
