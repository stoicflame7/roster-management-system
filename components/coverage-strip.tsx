"use client";

import { useMemo } from "react";
import { monthDates, requiredStaff } from "@/lib/engine";
import { useRoster } from "@/lib/store";
import type { CalendarType } from "@/lib/types";

const CAL_LABEL: Record<CalendarType, string> = {
  ALL_365: "365 days",
  DAILY_EXCEPT_HOLIDAYS: "Daily, closed on holidays",
  NO_SUNDAYS_HOLIDAYS: "Mon to Sat, closed on holidays",
};

export function CoverageStrip({ processIds }: { processIds: string[] }) {
  const { data, month, roster } = useRoster();
  const dates = useMemo(() => monthDates(month), [month]);
  const holidays = useMemo(() => new Set(data.holidays.map((h) => h.date)), [data.holidays]);

  if (processIds.length === 0) return null;
  const brandName = new Map(data.brands.map((b) => [b.id, b.name]));
  const processes = data.processes.filter((p) => processIds.includes(p.id));

  return (
    <div className="space-y-2">
      <h2 className="text-sm font-medium">Daily coverage (working / required)</h2>
      <div className="overflow-auto rounded-lg border">
        <table className="min-w-full border-collapse text-xs">
          <thead>
            <tr>
              <th className="sticky left-0 z-10 bg-background px-3 py-2 text-left font-medium">Process</th>
              {dates.map((d) => (
                <th key={d} className="min-w-8 px-1 py-2 text-center font-medium">
                  {Number(d.slice(8))}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {processes.map((p) => {
              const staff = new Set(data.assignments.filter((a) => a.processId === p.id).map((a) => a.employeeId));
              return (
                <tr key={p.id} className="border-t">
                  <td className="sticky left-0 z-10 whitespace-nowrap bg-background px-3 py-1.5">
                    <span className="font-medium">
                      {brandName.get(p.brandId)} {p.name}
                    </span>
                    <span className="ml-2 text-muted-foreground">{CAL_LABEL[p.calendar]}</span>
                  </td>
                  {dates.map((d) => {
                    const need = requiredStaff(p, d, holidays);
                    const working = [...staff].filter((id) => (roster[id]?.[d] ?? "WORK") === "WORK").length;
                    const style =
                      need === 0
                        ? "text-muted-foreground"
                        : working >= need
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200"
                          : "bg-rose-200 text-rose-900 dark:bg-rose-900/50 dark:text-rose-200";
                    return (
                      <td key={d} className="p-0.5 text-center">
                        <div
                          className={`flex h-6 min-w-7 items-center justify-center rounded ${style}`}
                          title={need === 0 ? "Closed" : `${working} working, ${need} required`}
                        >
                          {need === 0 ? "-" : `${working}/${need}`}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
