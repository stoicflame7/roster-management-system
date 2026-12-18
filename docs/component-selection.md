# Component selection

Everything here is free. No paid, Pro-only or subscription components are used.

| Component | Source | Used for | Why | License |
|---|---|---|---|---|
| Sidebar, Breadcrumb | shadcn/ui | App shell and navigation | Accessible, collapsible, nested nav, active state | MIT |
| Command | shadcn/ui (cmdk) | Global search (Ctrl+K) | Keyboard-first jump to employees, brands, pages | MIT |
| Popover, Badge | shadcn/ui | Notifications, severity labels | Light, consistent | MIT |
| Table | shadcn/ui | Employees, brands, processes | Dense, readable, unstyled enough to customise | MIT |
| Sheet | shadcn/ui | Employee profile and conflict drawers | Keeps the roster visible behind the detail | MIT |
| Dialog, Calendar | shadcn/ui | Leave requests, date picker | Accessible modals and date input | MIT |
| Select, Input, Tabs, Sonner | shadcn/ui | Filters, forms, view switching, toasts | One consistent control set | MIT |
| Chart (Recharts) | shadcn/ui | Coverage by day and brand | Matches the design system | MIT |
| Number Ticker | Magic UI | Dashboard KPI count-up | Subtle, one purpose | MIT (check repo LICENSE) |
| Sliding Tabs | 21st.dev | Roster view switcher | Distinct but restrained | Check component page license |
| Roster grid | Custom | Monthly roster | No library fits | Own code |

## Rejected
- React Bits (MIT + Commons Clause): free to use, but its backgrounds and text effects are decorative.
- Tremor: now free, but duplicates shadcn charts with a second style system.
- Astryx: beta, StyleX-based, charts only on a canary tag, would split the design system.
- 21st.dev full dashboards: style clash and per-author licenses.

## Design system
Neutral zinc surfaces, one restrained indigo accent, Inter, small radius, subtle borders, no shadows, dense tables.
