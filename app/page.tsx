"use client";
import { useAuth } from "@/lib/auth";
import { KpiCards } from "@/components/kpi-cards";
import { ConflictsPanel } from "@/components/conflicts-panel";
import { LeavePanel } from "@/components/leave-panel";
import { ManagePanel } from "@/components/manage-panel";
import { RosterViews } from "@/components/roster-views";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useRoster } from "@/lib/store";

function Section({ id, title, desc, children }: { id: string; title: string; desc: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20 space-y-3">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        <p className="text-sm text-muted-foreground">{desc}</p>
      </div>
      {children}
    </section>
  );
}

function Panel({ children, locked = false }: { children: React.ReactNode; locked?: boolean }) {
  return (
    <div className="rounded-2xl border bg-card p-4 shadow-sm md:p-5">
      <fieldset disabled={locked} className="m-0 min-w-0 border-0 p-0 disabled:opacity-80">{children}</fieldset>
    </div>
  );
}

export default function Page() {
  const { data, month, setMonth, reset } = useRoster();
  const { canEdit } = useAuth();
  const chips = [
    `${data.employees.length} employees`,
    `${data.brands.length} brands`,
    `${data.processes.length} processes`,
    `${data.pods.length} pods`,
  ];
  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">Smart Roster</h1>
          <div className="mt-2 flex flex-wrap gap-2">
            {chips.map((c) => (
              <span key={c} className="rounded-full border bg-card px-2.5 py-0.5 text-xs text-muted-foreground">{c}</span>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="h-9 rounded-lg border bg-background px-3 text-sm shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          />
          <Button variant="outline" disabled={!canEdit} onClick={() => reset()}>Reset data</Button>
        </div>
      </div>

      <section id="overview" className="scroll-mt-20">
        <KpiCards />
      </section>

      <Section id="roster" title="Roster" desc="View by company, pod, brand, process or employee. Click a W or O cell to move a weekly off.">
        <Panel><RosterViews /></Panel>
      </Section>

      <Section id="conflicts" title="Conflicts and coverage gaps" desc="Mandatory rules are errors. Preferences are warnings. Pick a suggestion to resolve.">
        <Panel locked={!canEdit}><ConflictsPanel /></Panel>
      </Section>

      <Section id="leaves" title="Leaves and comp-offs" desc="The impact is previewed before you add anything.">
        <Panel locked={!canEdit}><LeavePanel /></Panel>
      </Section>

      <Section id="manage" title="Manage data" desc="Add or edit employees, pods, brands, processes and assignments. No code changes needed.">
        <Panel locked={!canEdit}><ManagePanel /></Panel>
      </Section>
    </div>
  );
}
