import type { AppData, DayStatus, Employee, Process, Roster, Weekday } from "./types";

export type Suggestion = { kind: "COVER" | "MOVE_WEEKLY_OFF"; employeeId: string; text: string };

export type Conflict = {
  id: string;
  severity: "error" | "warning";
  kind: "NO_COVERAGE" | "UNDERSTAFFED" | "LEAVE_VIOLATION" | "MISSING_WEEKLY_OFF" | "LONG_STREAK";
  date?: string;
  processId?: string;
  employeeId?: string;
  message: string;
  suggestions: Suggestion[];
};

export const monthDates = (month: string): string[] => {
  const [y, m] = month.split("-").map(Number);
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`);
};

export const weekdayOf = (date: string): Weekday =>
  new Date(`${date}T00:00:00Z`).getUTCDay() as Weekday;

// Operating calendar of a process (separate from any employee's own schedule)
export const isOperating = (p: Process, date: string, holidays: Set<string>): boolean => {
  if (p.calendar === "ALL_365") return true;
  if (holidays.has(date)) return false;
  if (p.calendar === "NO_SUNDAYS_HOLIDAYS") return weekdayOf(date) !== 0;
  return true;
};

export const requiredStaff = (p: Process, date: string, holidays: Set<string>): number =>
  isOperating(p, date, holidays) ? (p.minStaffByWeekday?.[weekdayOf(date)] ?? p.minStaff) : 0;

const buildIndex = (data: AppData) => {
  const byProcess = new Map<string, string[]>(); // processId -> employeeIds (primary + backup)
  const byEmployee = new Map<string, string[]>(); // employeeId -> processIds (primary + backup)
  const primaryOf = new Map<string, string[]>(); // employeeId -> processIds (primary only)
  for (const a of data.assignments) {
    byProcess.set(a.processId, [...(byProcess.get(a.processId) ?? []), a.employeeId]);
    byEmployee.set(a.employeeId, [...(byEmployee.get(a.employeeId) ?? []), a.processId]);
    if (a.role === "primary") {
      primaryOf.set(a.employeeId, [...(primaryOf.get(a.employeeId) ?? []), a.processId]);
    }
  }
  return { byProcess, byEmployee, primaryOf };
};

const weekBlocks = (dates: string[], includeShort = false): string[][] => {
  const blocks: string[][] = [];
  for (let i = 0; i < dates.length; i += 7) blocks.push(dates.slice(i, i + 7));
  return includeShort ? blocks : blocks.filter((b) => b.length >= 4);
};

export function generateRoster(data: AppData, month: string): Roster {
  const dates = monthDates(month);
  const holidays = new Set(data.holidays.map((h) => h.date));
  const procById = new Map(data.processes.map((p) => [p.id, p]));
  const { byProcess, byEmployee, primaryOf } = buildIndex(data);
  const roster: Roster = {};

  // 1. Fixed days: public holidays (unless the employee runs a process operating that day), leaves, comp-offs
  for (const e of data.employees) {
    roster[e.id] = {};
    const mine = primaryOf.get(e.id) ?? [];
    for (const d of dates) {
      const worksHoliday = mine.some((pid) => isOperating(procById.get(pid)!, d, holidays));
      roster[e.id][d] = holidays.has(d) && !worksHoliday ? "HOLIDAY" : "WORK";
    }
  }
  for (const l of data.leaves) {
    if (roster[l.employeeId]?.[l.date] !== undefined) {
      roster[l.employeeId][l.date] = l.type === "LEAVE" ? "LEAVE" : "COMPOFF";
    }
  }

  // 2. Weekly offs: most constrained employees first, floaters and leads last
  const coverage = (pid: string, d: string) =>
    (byProcess.get(pid) ?? []).filter((eid) => roster[eid][d] === "WORK").length;
  const rank = (e: Employee) => (e.role === "agent" ? 1 : e.role === "floater" ? 2 : 3);
  const tight = (e: Employee) =>
    Math.min(99, ...(byEmployee.get(e.id) ?? []).map((pid) => (byProcess.get(pid) ?? []).length));
  const order = [...data.employees].sort((a, b) => rank(a) - rank(b) || tight(a) - tight(b));
  const offLoad: Record<string, number> = {};

  for (const e of order) {
    let prevOff = -1;
    for (const block of weekBlocks(dates, true)) {
      // a short last block gets a weekly off only if the streak would otherwise exceed 6 days
      if (block.length < 4 && dates.length - 1 - prevOff <= 6) continue;
      let best: string | null = null;
      let bestScore = Infinity;
      for (const d of block) {
        if (roster[e.id][d] !== "WORK") continue;
        let score = 0;
        // mandatory: do not take the day off if it drops any process below its requirement
        for (const pid of byEmployee.get(e.id) ?? []) {
          const need = requiredStaff(procById.get(pid)!, d, holidays);
          if (need > 0 && coverage(pid, d) - 1 < need) score += 1000;
        }
        // preferences and fairness: preferred day, spread offs across days, avoid long streaks
        if (weekdayOf(d) === e.preferredOffDay) score -= 5;
        score += (offLoad[d] ?? 0) * 0.5;
        score += Math.max(0, dates.indexOf(d) - prevOff - 7) * 3;
        if (score < bestScore) {
          bestScore = score;
          best = d;
        }
      }
      if (best) {
        roster[e.id][best] = "WEEKLY_OFF";
        offLoad[best] = (offLoad[best] ?? 0) + 1;
        prevOff = dates.indexOf(best);
      }
    }
  }
  return roster;
}

// Re-apply leaves and comp-offs from the data onto an existing roster (used after a change)
export function applyLeaves(data: AppData, roster: Roster): Roster {
  const next: Roster = Object.fromEntries(Object.entries(roster).map(([k, v]) => [k, { ...v }]));
  for (const l of data.leaves) {
    if (next[l.employeeId]?.[l.date] !== undefined) {
      next[l.employeeId][l.date] = l.type === "LEAVE" ? "LEAVE" : "COMPOFF";
    }
  }
  return next;
}

export function validateRoster(data: AppData, roster: Roster, month: string): Conflict[] {
  const dates = monthDates(month);
  const holidays = new Set(data.holidays.map((h) => h.date));
  const emp = new Map(data.employees.map((e) => [e.id, e]));
  const brand = new Map(data.brands.map((b) => [b.id, b]));
  const { byProcess, byEmployee } = buildIndex(data);
  const conflicts: Conflict[] = [];

  const name = (id: string) => emp.get(id)?.name ?? id;
  const statusOf = (eid: string, d: string): DayStatus => roster[eid]?.[d] ?? "WORK";
  const label = (p: Process) => `${brand.get(p.brandId)?.name ?? p.brandId} ${p.name}`;

  const suggest = (p: Process, d: string): Suggestion[] => {
    const staff = byProcess.get(p.id) ?? [];
    const out: Suggestion[] = staff
      .filter((eid) => statusOf(eid, d) === "WEEKLY_OFF")
      .map((eid) => ({
        kind: "MOVE_WEEKLY_OFF" as const,
        employeeId: eid,
        text: `Move ${name(eid)}'s weekly off from ${d} to another day.`,
      }));
    const brandPod = brand.get(p.brandId)?.podId;
    const covers = data.employees
      .filter((e) => !staff.includes(e.id) && e.role !== "lead" && statusOf(e.id, d) === "WORK")
      .map((e) => ({
        e,
        score: (e.role === "floater" ? 0 : 10) + (e.podId === brandPod ? 0 : 5) + (byEmployee.get(e.id)?.length ?? 0),
      }))
      .sort((a, b) => a.score - b.score)
      .slice(0, 3)
      .map(({ e }) => ({
        kind: "COVER" as const,
        employeeId: e.id,
        text: `Ask ${e.name} (${e.role}, ${e.podId}) to cover ${label(p)} on ${d}.`,
      }));
    return [...out, ...covers];
  };

  // Coverage: every process, every operating day
  for (const p of data.processes) {
    const staff = byProcess.get(p.id) ?? [];
    for (const d of dates) {
      const need = requiredStaff(p, d, holidays);
      if (need === 0) continue;
      const working = staff.filter((eid) => statusOf(eid, d) === "WORK");
      if (working.length >= need) continue;
      const away = staff
        .filter((eid) => statusOf(eid, d) !== "WORK")
        .map((eid) => `${name(eid)} (${statusOf(eid, d).replace("_", " ").toLowerCase()})`);
      const who = staff.length ? `Unavailable: ${away.join(", ")}.` : "No one is assigned.";
      conflicts.push({
        id: `cov-${p.id}-${d}`,
        severity: "error",
        kind: working.length === 0 ? "NO_COVERAGE" : "UNDERSTAFFED",
        date: d,
        processId: p.id,
        message:
          working.length === 0
            ? `${label(p)} needs ${need} on ${d} but nobody is working. ${who}`
            : `${label(p)} needs ${need} on ${d} but only ${working.length} working. ${who}`,
        suggestions: suggest(p, d),
      });
    }
  }

  // Approved leave must not be overridden by a working day
  for (const l of data.leaves) {
    if (l.date.startsWith(month) && statusOf(l.employeeId, l.date) === "WORK") {
      conflicts.push({
        id: `leave-${l.id}`,
        severity: "error",
        kind: "LEAVE_VIOLATION",
        date: l.date,
        employeeId: l.employeeId,
        message: `${name(l.employeeId)} has approved ${l.type === "LEAVE" ? "leave" : "comp-off"} on ${l.date} but is scheduled to work.`,
        suggestions: [],
      });
    }
  }

  // Employee rules: one weekly off per week, no more than 6 working days in a row
  for (const e of data.employees) {
    for (const block of weekBlocks(dates)) {
      if (!block.some((d) => statusOf(e.id, d) === "WEEKLY_OFF")) {
        conflicts.push({
          id: `off-${e.id}-${block[0]}`,
          severity: "warning",
          kind: "MISSING_WEEKLY_OFF",
          employeeId: e.id,
          date: block[0],
          message: `${e.name} has no weekly off between ${block[0]} and ${block[block.length - 1]}.`,
          suggestions: [],
        });
      }
    }
    let run = 0;
    for (const d of dates) {
      run = statusOf(e.id, d) === "WORK" ? run + 1 : 0;
      if (run === 7) {
        conflicts.push({
          id: `streak-${e.id}-${d}`,
          severity: "warning",
          kind: "LONG_STREAK",
          employeeId: e.id,
          date: d,
          message: `${e.name} works more than 6 days in a row (through at least ${d}).`,
          suggestions: [],
        });
      }
    }
  }

  return conflicts.sort(
    (a, b) => (a.severity === b.severity ? 0 : a.severity === "error" ? -1 : 1) || (a.date ?? "").localeCompare(b.date ?? ""),
  );
}
// Find another day in the same 7-day block where this employee can be off without dropping any process below its requirement
export function findSafeOffDay(
  data: AppData,
  roster: Roster,
  month: string,
  employeeId: string,
  date: string,
): string | null {
  const dates = monthDates(month);
  const holidays = new Set(data.holidays.map((h) => h.date));
  const { byProcess, byEmployee } = buildIndex(data);
  const procById = new Map(data.processes.map((p) => [p.id, p]));
  const start = Math.floor(dates.indexOf(date) / 7) * 7;

  for (const x of dates.slice(start, start + 7)) {
    if (x === date || (roster[employeeId]?.[x] ?? "WORK") !== "WORK") continue;
    const safe = (byEmployee.get(employeeId) ?? []).every((pid) => {
      const need = requiredStaff(procById.get(pid)!, x, holidays);
      const others = (byProcess.get(pid) ?? []).filter(
        (id) => id !== employeeId && (roster[id]?.[x] ?? "WORK") === "WORK",
      ).length;
      return need === 0 || others >= need;
    });
    if (safe) return x;
  }
  return null;
}
