# Roster Manager

A browser-based monthly roster tool for an operations team that runs support and operations for several D2C brands. It generates a roster, checks coverage, flags conflicts with reasons, and lets a manager change data and rosters without editing code.

**Live app:** https://roster-management-system-three.vercel.app (no login, sample data preloaded)

## What it does

- 36 sample employees, 4 pods with leads, 22 brands (18 single-employee, 4 with two or three employees), 35 processes (CS, ACC, NDR)
- Per-process operating calendars: 365 days, daily except public holidays, or closed on Sundays and public holidays
- Minimum staff per process, with optional per-weekday minimums (for example 2 people on Fridays)
- Monthly roster generation with weekly offs, public holidays, leaves, comp-offs and employee preferences
- Views: company, pod, brand, process and employee, with name search and a daily coverage strip (working / required)
- Conflict detection with plain explanations and one-click resolutions (move a weekly off, add a backup)
- Leave and comp-off form that previews how many new coverage errors it would cause before it is added
- Manage employees, pods, brands, processes, calendars and assignments from the UI, no code changes

## Run it locally

    npm install
    npm run dev

Open http://localhost:3000. No environment variables are needed, so there is no `.env.example`. Data is saved in the browser (localStorage). The Reset data button restores the sample data.

Engine checks without the UI:

    npx tsx scripts/check-engine.ts
    npx tsx scripts/check-change.ts

## Project layout

- `lib/types.ts`: data model
- `lib/seed.ts`: sample data
- `lib/engine.ts`: roster generation, validation and suggestions (plain TypeScript, no UI code)
- `lib/store.tsx`: shared state and persistence
- `components/`: roster grid, views, coverage strip, conflicts panel, leave panel, manage panel
- `docs/component-selection.md`: UI components used and their licenses

## Assumptions

- A weekly off is one day in each 7-day block starting on the 1st of the month. A short last block gets one only if the employee would otherwise work more than 6 days in a row.
- An employee gets the public holiday off unless one of their primary processes operates that day.
- A backup assignee counts towards coverage on days they are working.
- Pod leads are not assigned to processes. Sunday is day 0. Holidays in the sample data are examples (25 Dec, 1 Jan, 26 Jan).
- Any leave entered is treated as approved. There is no approval workflow.

## Tell us how you think

**1. How did you model employees, brands, processes, pods and their relationships?**
A pod has a lead. An employee belongs to a pod and has a role (agent, floater or lead) and an optional preferred off day. A brand belongs to a pod. A process belongs to a brand and carries its operating calendar, minimum staff and optional per-weekday minimums. An assignment links an employee to a process as primary or backup. That many-to-many link lets one employee serve several brands and a process have several employees. The brand's operating calendar lives on the process, while an employee's schedule is stored separately as employee, then date, then status, so the two are never confused. Everything is data, so the manager can change it in the UI.

**2. How does the system generate a roster and decide whether it satisfies the constraints?**
Generation first fixes holidays, leaves and comp-offs. It then gives each employee one weekly off per 7-day block, handling the most constrained employees first. Each candidate day is scored: a very large penalty if it would drop any of the employee's processes below its requirement (mandatory), a bonus for the preferred weekday, a small penalty for days that already have many offs, and a penalty for creating a streak of more than 6 working days. Validation is a separate function. For every process and every day it computes the required staff (calendar, minimum, weekday override) and compares it with the assigned employees who are working. It also checks that approved leave is not overridden, that every week has a weekly off and that nobody works more than 6 days in a row. Coverage and leave problems are errors. The others are warnings.

**3. How did you handle single-resource brands versus brands with multiple employees?**
There is no special case in the code. A single-employee brand is a process with one primary employee. Because that employee's weekly off can fall on a day the process operates, the generator finds no safe day, and the validator reports a gap. My first run reported 69 such gaps because the sample data had 7-day single-owner brands with no backup. I fixed the data by adding five floaters as backups, and the same run then reported none. Brands with several employees share a process (two people, minimum one) so one can be off while the other covers, and some processes need more people on specific days.

**4. What happens when an employee who manages all processes for a brand is unavailable on a required day?**
If a backup is working that day, the process stays covered. If not, the validator raises an error for that process and date, naming who is unavailable and why (leave, weekly off, comp-off). It then suggests resolutions: move an assignee's weekly off to another safe day in the same week, or add a working floater or colleague as a backup. Both can be applied with one click. When a manager enters a leave, the form first says how many new coverage errors it would cause.

**5. How does the system handle conflicting requirements or insufficient staffing?**
It separates mandatory constraints (coverage, approved leave) from preferences (preferred off day, spreading offs). Coverage always wins over a preferred day. If coverage cannot be met, the tool does not hide it: the gap appears in the conflicts panel with the date, process and reason, rings the affected cells on the grid and turns the coverage strip red. The manager decides how to resolve it.

**6. Which parts did you automate, and which are under human control?**
Automated: roster generation, validation, the pre-add impact preview and suggestions. Human: entering and approving leave, choosing which suggestion to apply (nothing is applied without a click), editing individual cells, and deciding when a roster is final. Staffing changes affect people, so the tool recommends and explains but never reshuffles silently.

**7. If the company doubled its team and brand count, what would you change?**
Move data from browser storage to a database behind an API with authentication and roles for pod leads and operations managers. Revalidate only the processes and days affected by a change instead of the whole month. Move generation to a server job, and replace the greedy generator with a constraint solver (such as OR-Tools CP-SAT) for better fairness and optimality. Virtualise the roster grid for larger teams.

**8. With one more week, what would you improve first?**
Persistence and login, then an approval workflow for leave and roster publishing. Next would be solver-based generation with fair weekly offs, unit tests for the engine, shift support, CSV and Excel export, and AI-written explanations of conflicts.

## Known limitations

- Data lives in the browser, so it is not shared between users.
- Generation is greedy and not guaranteed optimal. Hard cases show up as flagged conflicts.
- No shifts, no leave approval workflow and no export yet.
