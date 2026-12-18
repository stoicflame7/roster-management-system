"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useRoster } from "@/lib/store";
import type { Assignment, CalendarType, Employee, Process, Weekday } from "@/lib/types";

type Tab = "employees" | "brands" | "assignments";

const sel = "h-9 rounded-md border bg-background px-2 text-sm";
const CALS: { value: CalendarType; label: string }[] = [
  { value: "ALL_365", label: "365 days (Sundays and holidays too)" },
  { value: "DAILY_EXCEPT_HOLIDAYS", label: "Daily, closed on public holidays" },
  { value: "NO_SUNDAYS_HOLIDAYS", label: "Closed Sundays and public holidays" },
];
const DAYS = ["S", "M", "T", "W", "T", "F", "S"];
const uid = (p: string) => `${p}${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;

export function ManagePanel() {
  const { data, updateData } = useRoster();
  const [tab, setTab] = useState<Tab>("employees");
  const [note, setNote] = useState("");
  const [newEmp, setNewEmp] = useState<{ name: string; podId: string; role: Employee["role"] }>({
    name: "",
    podId: "",
    role: "agent",
  });
  const [newPod, setNewPod] = useState({ name: "", leadId: "" });
  const [newBrand, setNewBrand] = useState({ name: "", podId: "" });
  const [procDraft, setProcDraft] = useState<Record<string, { name: string; calendar: CalendarType }>>({});
  const [assignDraft, setAssignDraft] = useState<Record<string, { employeeId: string; role: Assignment["role"] }>>({});

  const empName = (id: string) => data.employees.find((e) => e.id === id)?.name ?? id;
  const brandOf = (id: string) => data.brands.find((b) => b.id === id)?.name ?? id;

  const patchEmployee = (id: string, patch: Partial<Employee>) =>
    updateData((d) => ({ ...d, employees: d.employees.map((e) => (e.id === id ? { ...e, ...patch } : e)) }));
  const patchProcess = (id: string, patch: Partial<Process>) =>
    updateData((d) => ({ ...d, processes: d.processes.map((p) => (p.id === id ? { ...p, ...patch } : p)) }));

  const addEmployee = () => {
    const name = newEmp.name.trim();
    const podId = newEmp.podId || data.pods[0]?.id;
    if (!name || !podId) return;
    updateData((d) => ({ ...d, employees: [...d.employees, { id: uid("e"), name, podId, role: newEmp.role }] }));
    setNewEmp({ ...newEmp, name: "" });
    setNote(`${name} added. Assign them to a process, then click Generate roster to include them.`);
  };

  const removeEmployee = (id: string) => {
    if (data.pods.some((p) => p.leadId === id)) {
      setNote(`${empName(id)} is a pod lead. Choose another lead for that pod first.`);
      return;
    }
    updateData((d) => ({
      ...d,
      employees: d.employees.filter((e) => e.id !== id),
      assignments: d.assignments.filter((a) => a.employeeId !== id),
      leaves: d.leaves.filter((l) => l.employeeId !== id),
    }));
    setNote(`${empName(id)} removed, with their assignments and leave.`);
  };

  const addPod = () => {
    const name = newPod.name.trim();
    const leadId = newPod.leadId || data.employees[0]?.id;
    if (!name || !leadId) return;
    updateData((d) => ({ ...d, pods: [...d.pods, { id: uid("p"), name, leadId }] }));
    setNewPod({ name: "", leadId: "" });
  };

  const removePod = (id: string) => {
    if (data.employees.some((e) => e.podId === id) || data.brands.some((b) => b.podId === id)) {
      setNote("This pod still has employees or brands. Move them first.");
      return;
    }
    updateData((d) => ({ ...d, pods: d.pods.filter((p) => p.id !== id) }));
  };

  const addBrand = () => {
    const name = newBrand.name.trim();
    const podId = newBrand.podId || data.pods[0]?.id;
    if (!name || !podId) return;
    updateData((d) => ({ ...d, brands: [...d.brands, { id: uid("b"), name, podId }] }));
    setNewBrand({ ...newBrand, name: "" });
  };

  const removeBrand = (id: string) => {
    const pids = data.processes.filter((p) => p.brandId === id).map((p) => p.id);
    updateData((d) => ({
      ...d,
      brands: d.brands.filter((b) => b.id !== id),
      processes: d.processes.filter((p) => p.brandId !== id),
      assignments: d.assignments.filter((a) => !pids.includes(a.processId)),
    }));
  };

  const addProcess = (brandId: string) => {
    const draft = procDraft[brandId] ?? { name: "", calendar: "DAILY_EXCEPT_HOLIDAYS" as CalendarType };
    const name = draft.name.trim();
    if (!name) return;
    updateData((d) => ({
      ...d,
      processes: [...d.processes, { id: uid("pr"), brandId, name, calendar: draft.calendar, minStaff: 1 }],
    }));
    setProcDraft({ ...procDraft, [brandId]: { ...draft, name: "" } });
  };

  const removeProcess = (id: string) =>
    updateData((d) => ({
      ...d,
      processes: d.processes.filter((p) => p.id !== id),
      assignments: d.assignments.filter((a) => a.processId !== id),
    }));

  const addAssignment = (processId: string) => {
    const draft = assignDraft[processId] ?? { employeeId: "", role: "primary" as Assignment["role"] };
    if (!draft.employeeId) return;
    if (data.assignments.some((a) => a.processId === processId && a.employeeId === draft.employeeId)) {
      setNote(`${empName(draft.employeeId)} is already assigned to this process.`);
      return;
    }
    updateData((d) => ({
      ...d,
      assignments: [...d.assignments, { id: uid("a"), employeeId: draft.employeeId, processId, role: draft.role }],
    }));
  };

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-medium">Manage team, brands and assignments</h2>
        <Tabs value={tab} onValueChange={(v) => setTab(String(v) as Tab)}>
          <TabsList>
            <TabsTrigger value="employees">Employees and pods</TabsTrigger>
            <TabsTrigger value="brands">Brands and processes</TabsTrigger>
            <TabsTrigger value="assignments">Assignments</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
      <p className="text-xs text-muted-foreground">
        Changes are saved in this browser and checked at once. Click Generate roster at the top to rebuild the roster after
        structural changes.
      </p>
      {note && <p className="rounded-md border bg-muted px-3 py-2 text-sm">{note}</p>}

      {tab === "employees" && (
        <div className="space-y-4">
          <div className="max-h-[50vh] overflow-auto rounded-lg border">
            <table className="min-w-full text-sm">
              <thead className="sticky top-0 bg-background text-left text-xs text-muted-foreground">
                <tr>
                  <th className="p-2">Name</th>
                  <th className="p-2">Pod</th>
                  <th className="p-2">Role</th>
                  <th className="p-2">Preferred off</th>
                  <th className="p-2" />
                </tr>
              </thead>
              <tbody>
                {data.employees.map((e) => (
                  <tr key={e.id} className="border-t">
                    <td className="p-1.5">
                      <Input value={e.name} onChange={(ev) => patchEmployee(e.id, { name: ev.target.value })} className="h-8 w-40" />
                    </td>
                    <td className="p-1.5">
                      <select value={e.podId} onChange={(ev) => patchEmployee(e.id, { podId: ev.target.value })} className={sel}>
                        {data.pods.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="p-1.5">
                      <select
                        value={e.role}
                        onChange={(ev) => patchEmployee(e.id, { role: ev.target.value as Employee["role"] })}
                        className={sel}
                      >
                        <option value="agent">agent</option>
                        <option value="floater">floater</option>
                        <option value="lead">lead</option>
                      </select>
                    </td>
                    <td className="p-1.5">
                      <select
                        value={e.preferredOffDay ?? ""}
                        onChange={(ev) =>
                          patchEmployee(e.id, {
                            preferredOffDay: ev.target.value === "" ? undefined : (Number(ev.target.value) as Weekday),
                          })
                        }
                        className={sel}
                      >
                        <option value="">No preference</option>
                        {["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map((n, i) => (
                          <option key={n} value={i}>
                            {n}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="p-1.5 text-right">
                      <Button size="sm" variant="ghost" onClick={() => removeEmployee(e.id)}>
                        Remove
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-end gap-2 rounded-lg border p-3">
            <Input
              value={newEmp.name}
              onChange={(e) => setNewEmp({ ...newEmp, name: e.target.value })}
              placeholder="New employee name"
              className="h-9 w-48"
            />
            <select value={newEmp.podId || data.pods[0]?.id} onChange={(e) => setNewEmp({ ...newEmp, podId: e.target.value })} className={sel}>
              {data.pods.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <select value={newEmp.role} onChange={(e) => setNewEmp({ ...newEmp, role: e.target.value as Employee["role"] })} className={sel}>
              <option value="agent">agent</option>
              <option value="floater">floater</option>
              <option value="lead">lead</option>
            </select>
            <Button onClick={addEmployee} disabled={!newEmp.name.trim()}>
              Add employee
            </Button>
          </div>

          <div className="space-y-2 rounded-lg border p-3">
            <h3 className="text-xs font-medium text-muted-foreground">Pods and pod leads</h3>
            {data.pods.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center gap-2 text-sm">
                <span className="w-20 font-medium">{p.name}</span>
                <span className="text-muted-foreground">Lead</span>
                <select
                  value={p.leadId}
                  onChange={(e) => updateData((d) => ({ ...d, pods: d.pods.map((x) => (x.id === p.id ? { ...x, leadId: e.target.value } : x)) }))}
                  className={sel}
                >
                  {data.employees.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name}
                    </option>
                  ))}
                </select>
                <Button size="sm" variant="ghost" onClick={() => removePod(p.id)}>
                  Remove pod
                </Button>
              </div>
            ))}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Input value={newPod.name} onChange={(e) => setNewPod({ ...newPod, name: e.target.value })} placeholder="New pod name" className="h-9 w-40" />
              <select value={newPod.leadId || data.employees[0]?.id} onChange={(e) => setNewPod({ ...newPod, leadId: e.target.value })} className={sel}>
                {data.employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
              <Button size="sm" onClick={addPod} disabled={!newPod.name.trim()}>
                Add pod
              </Button>
            </div>
          </div>
        </div>
      )}

      {tab === "brands" && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-end gap-2 rounded-lg border p-3">
            <Input value={newBrand.name} onChange={(e) => setNewBrand({ ...newBrand, name: e.target.value })} placeholder="New brand name" className="h-9 w-48" />
            <select value={newBrand.podId || data.pods[0]?.id} onChange={(e) => setNewBrand({ ...newBrand, podId: e.target.value })} className={sel}>
              {data.pods.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <Button onClick={addBrand} disabled={!newBrand.name.trim()}>
              Add brand
            </Button>
          </div>

          <div className="max-h-[60vh] space-y-3 overflow-auto">
            {data.brands.map((b) => {
              const processes = data.processes.filter((p) => p.brandId === b.id);
              const draft = procDraft[b.id] ?? { name: "", calendar: "DAILY_EXCEPT_HOLIDAYS" as CalendarType };
              return (
                <div key={b.id} className="space-y-2 rounded-lg border p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Input
                      value={b.name}
                      onChange={(e) => updateData((d) => ({ ...d, brands: d.brands.map((x) => (x.id === b.id ? { ...x, name: e.target.value } : x)) }))}
                      className="h-8 w-48 font-medium"
                    />
                    <select
                      value={b.podId}
                      onChange={(e) => updateData((d) => ({ ...d, brands: d.brands.map((x) => (x.id === b.id ? { ...x, podId: e.target.value } : x)) }))}
                      className={sel}
                    >
                      {data.pods.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                    <Button size="sm" variant="ghost" onClick={() => removeBrand(b.id)}>
                      Remove brand
                    </Button>
                  </div>

                  {processes.map((p) => (
                    <div key={p.id} className="flex flex-wrap items-center gap-2 rounded-md bg-muted/40 p-2 text-sm">
                      <Input value={p.name} onChange={(e) => patchProcess(p.id, { name: e.target.value })} className="h-8 w-24" />
                      <select value={p.calendar} onChange={(e) => patchProcess(p.id, { calendar: e.target.value as CalendarType })} className={sel}>
                        {CALS.map((c) => (
                          <option key={c.value} value={c.value}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                      <label className="flex items-center gap-1 text-xs text-muted-foreground">
                        Min staff
                        <input
                          type="number"
                          min={0}
                          value={p.minStaff}
                          onChange={(e) => patchProcess(p.id, { minStaff: Math.max(0, Number(e.target.value)) })}
                          className="h-8 w-14 rounded border bg-background px-1 text-center text-sm"
                        />
                      </label>
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        Day minimums
                        {DAYS.map((label, wd) => (
                          <input
                            key={wd}
                            type="number"
                            min={0}
                            title={["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][wd]}
                            aria-label={`Minimum staff on weekday ${label}`}
                            placeholder={`${label}`}
                            value={p.minStaffByWeekday?.[wd as Weekday] ?? ""}
                            onChange={(e) => {
                              const next = { ...(p.minStaffByWeekday ?? {}) };
                              if (e.target.value === "") delete next[wd as Weekday];
                              else next[wd as Weekday] = Math.max(0, Number(e.target.value));
                              patchProcess(p.id, { minStaffByWeekday: next });
                            }}
                            className="h-8 w-9 rounded border bg-background px-1 text-center text-xs"
                          />
                        ))}
                      </span>
                      <Button size="sm" variant="ghost" onClick={() => removeProcess(p.id)}>
                        Remove
                      </Button>
                    </div>
                  ))}

                  <div className="flex flex-wrap items-center gap-2">
                    <Input
                      value={draft.name}
                      onChange={(e) => setProcDraft({ ...procDraft, [b.id]: { ...draft, name: e.target.value } })}
                      placeholder="New process (CS, ACC, NDR, Retention)"
                      className="h-8 w-60"
                    />
                    <select
                      value={draft.calendar}
                      onChange={(e) => setProcDraft({ ...procDraft, [b.id]: { ...draft, calendar: e.target.value as CalendarType } })}
                      className={sel}
                    >
                      {CALS.map((c) => (
                        <option key={c.value} value={c.value}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                    <Button size="sm" onClick={() => addProcess(b.id)} disabled={!draft.name.trim()}>
                      Add process
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === "assignments" && (
        <div className="max-h-[65vh] space-y-2 overflow-auto">
          {data.processes.map((p) => {
            const list = data.assignments.filter((a) => a.processId === p.id);
            const draft = assignDraft[p.id] ?? { employeeId: "", role: "primary" as Assignment["role"] };
            return (
              <div key={p.id} className="flex flex-wrap items-center gap-2 rounded-lg border p-2 text-sm">
                <span className="w-56 font-medium">
                  {brandOf(p.brandId)} {p.name}
                </span>
                {list.length === 0 && <Badge variant="destructive">No one assigned</Badge>}
                {list.length > 0 && !list.some((a) => a.role === "primary") && <Badge variant="outline">No primary</Badge>}
                {list.map((a) => (
                  <span key={a.id} className="flex items-center gap-1 rounded-md border px-2 py-0.5">
                    {empName(a.employeeId)}
                    <span className="text-xs text-muted-foreground">{a.role}</span>
                    <button
                      type="button"
                      aria-label={`Remove ${empName(a.employeeId)}`}
                      className="text-muted-foreground hover:text-foreground"
                      onClick={() => updateData((d) => ({ ...d, assignments: d.assignments.filter((x) => x.id !== a.id) }))}
                    >
                      ×
                    </button>
                  </span>
                ))}
                <span className="ml-auto flex items-center gap-1">
                  <select
                    value={draft.employeeId}
                    onChange={(e) => setAssignDraft({ ...assignDraft, [p.id]: { ...draft, employeeId: e.target.value } })}
                    className={sel}
                  >
                    <option value="">Add employee</option>
                    {data.employees.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={draft.role}
                    onChange={(e) => setAssignDraft({ ...assignDraft, [p.id]: { ...draft, role: e.target.value as Assignment["role"] } })}
                    className={sel}
                  >
                    <option value="primary">primary</option>
                    <option value="backup">backup</option>
                  </select>
                  <Button size="sm" onClick={() => addAssignment(p.id)} disabled={!draft.employeeId}>
                    Add
                  </Button>
                </span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
