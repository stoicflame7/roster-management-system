"use client";
import { useEffect, useState } from "react";
import {
  AlertTriangle, CalendarDays, LayoutDashboard, Menu, Moon, Plane, Settings2, Sun, X, LogOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRoster } from "@/lib/store";
import { useAuth } from "@/lib/auth";

const NAV = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "roster", label: "Roster", icon: CalendarDays },
  { id: "conflicts", label: "Conflicts", icon: AlertTriangle },
  { id: "leaves", label: "Leaves", icon: Plane },
  { id: "manage", label: "Manage data", icon: Settings2 },
];

function useDark() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);
  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {}
  };
  return { dark, toggle };
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { conflicts, regenerate } = useRoster();
  const { dark, toggle } = useDark();
  const { user, canEdit, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("overview");
  const errors = conflicts.filter((c) => c.severity === "error").length;

  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => e.isIntersecting && setActive(e.target.id));
      },
      { rootMargin: "-30% 0px -60% 0px" },
    );
    NAV.forEach((n) => {
      const el = document.getElementById(n.id);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, []);

  const go = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    setActive(id);
    setOpen(false);
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      {open && (
        <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r bg-card transition-transform lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-14 items-center justify-between border-b px-4">
          <div className="flex items-center gap-2 font-semibold">
            <span className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <CalendarDays className="size-4" />
            </span>
            Roster Manager
          </div>
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setOpen(false)}>
            <X className="size-4" />
          </Button>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {NAV.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => go(id)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                active === id
                  ? "bg-accent font-medium text-accent-foreground"
                  : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
              }`}
            >
              <Icon className="size-4" />
              {label}
              {id === "conflicts" && errors > 0 && (
                <span className="ml-auto rounded-full bg-rose-500 px-1.5 text-xs text-white">{errors}</span>
              )}
            </button>
          ))}
        </nav>
        <div className="space-y-3 border-t p-4 text-xs text-muted-foreground">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate">{user?.email}</span>
            <span className="rounded-full border px-2 py-0.5 text-[10px] uppercase">{user?.role}</span>
          </div>
          <Button variant="outline" size="sm" className="w-full" onClick={logout}>
            <LogOut className="mr-2 size-3.5" /> Sign out
          </Button>
        </div>
      </aside>

      <div className="lg:pl-60">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setOpen(true)}>
            <Menu className="size-4" />
          </Button>
          <div className="text-sm font-medium capitalize text-muted-foreground">
            {NAV.find((n) => n.id === active)?.label}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                errors
                  ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                  : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
              }`}
            >
              {errors ? `${errors} coverage error${errors > 1 ? "s" : ""}` : "Ready to publish"}
            </span>
            <Button size="sm" disabled={!canEdit} onClick={() => regenerate()}>Generate roster</Button>
            <Button variant="outline" size="icon" onClick={toggle} aria-label="Toggle dark mode">
              {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </Button>
          </div>
        </header>
        <main
          className="mx-auto max-w-[1400px] space-y-6 p-4 md:p-6"
          onClickCapture={(e) => {
            if (canEdit) return;
            const t = e.target as HTMLElement;
            if (t.closest("#roster") && !t.closest('[role="tablist"],select,input,label,option')) {
              e.preventDefault();
              e.stopPropagation();
            }
          }}
        >
          {!canEdit && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-sm text-amber-700 dark:text-amber-300">
              Viewer mode: read-only. Sign in as admin to edit.
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
