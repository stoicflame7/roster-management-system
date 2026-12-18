"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { seedData } from "./seed";
import { applyLeaves, findSafeOffDay, generateRoster, monthDates, validateRoster, type Conflict } from "./engine";
import type { AppData, DayStatus, Roster } from "./types";

const KEY = "roster-app-v1";
const DEFAULT_MONTH = "2026-12";

type Store = {
  data: AppData;
  month: string;
  roster: Roster;
  conflicts: Conflict[];
  setMonth: (m: string) => void;
  regenerate: () => void;
  setCell: (employeeId: string, date: string, status: DayStatus) => void;
  updateData: (fn: (d: AppData) => AppData) => void;
  reset: () => void;
  moveWeeklyOff: (employeeId: string, date: string) => string | null;
  addBackup: (employeeId: string, processId: string) => void;
};

// Keep the roster in step with the data: new employees get a row, removed leaves free the day
const sync = (data: AppData, roster: Roster, month: string): Roster => {
  const dates = monthDates(month);
  const leaveKeys = new Set(data.leaves.map((l) => `${l.employeeId}|${l.date}`));
  const next: Roster = {};
  for (const e of data.employees) {
    next[e.id] = {};
    for (const d of dates) {
      const cur = roster[e.id]?.[d] ?? "WORK";
      const stale = (cur === "LEAVE" || cur === "COMPOFF") && !leaveKeys.has(`${e.id}|${d}`);
      next[e.id][d] = stale ? "WORK" : cur;
    }
  }
  return applyLeaves(data, next);
};

const Ctx = createContext<Store | null>(null);

export function RosterProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(seedData);
  const [month, setMonthState] = useState(DEFAULT_MONTH);
  const [roster, setRoster] = useState<Roster>(() => generateRoster(seedData, DEFAULT_MONTH));
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        setData(saved.data);
        setMonthState(saved.month);
        setRoster(saved.roster);
      }
    } catch {
      // ignore unreadable saved data
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(KEY, JSON.stringify({ data, month, roster }));
    } catch {
      // storage unavailable
    }
  }, [data, month, roster, loaded]);

  const conflicts = useMemo(() => validateRoster(data, roster, month), [data, roster, month]);

  const store: Store = {
    data,
    month,
    roster,
    conflicts,
    setMonth: (m) => {
      setMonthState(m);
      setRoster(generateRoster(data, m));
    },
    regenerate: () => setRoster(generateRoster(data, month)),
    setCell: (employeeId, date, status) =>
      setRoster((r) => ({ ...r, [employeeId]: { ...r[employeeId], [date]: status } })),
    updateData: (fn) => {
      const nd = fn(data);
      setData(nd);
      setRoster((r) => sync(nd, r, month));
    },
    reset: () => {
      setData(seedData);
      setMonthState(DEFAULT_MONTH);
      setRoster(generateRoster(seedData, DEFAULT_MONTH));
    },
    moveWeeklyOff: (employeeId, date) => {
      const to = findSafeOffDay(data, roster, month, employeeId, date);
      if (to) {
        setRoster((r) => ({ ...r, [employeeId]: { ...r[employeeId], [date]: "WORK", [to]: "WEEKLY_OFF" } }));
      }
      return to;
    },
    addBackup: (employeeId, processId) =>
      store.updateData((d) => ({
        ...d,
        assignments: [...d.assignments, { id: `a${Date.now()}`, employeeId, processId, role: "backup" }],
      })),
  };

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useRoster(): Store {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useRoster must be used inside RosterProvider");
  return ctx;
}
