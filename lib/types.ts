export type CalendarType = "ALL_365" | "DAILY_EXCEPT_HOLIDAYS" | "NO_SUNDAYS_HOLIDAYS";
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sunday

export type Pod = { id: string; name: string; leadId: string };

export type Employee = {
  id: string;
  name: string;
  podId: string;
  role: "lead" | "agent" | "floater";
  preferredOffDay?: Weekday;
};

export type Brand = { id: string; name: string; podId: string };

export type Process = {
  id: string;
  brandId: string;
  name: string;
  calendar: CalendarType;
  minStaff: number;
  minStaffByWeekday?: Partial<Record<Weekday, number>>;
};

export type Assignment = {
  id: string;
  employeeId: string;
  processId: string;
  role: "primary" | "backup";
};

export type Leave = { id: string; employeeId: string; date: string; type: "LEAVE" | "COMPOFF" };
export type Holiday = { date: string; name: string };

export type AppData = {
  pods: Pod[];
  employees: Employee[];
  brands: Brand[];
  processes: Process[];
  assignments: Assignment[];
  leaves: Leave[];
  holidays: Holiday[];
};

export type DayStatus = "WORK" | "WEEKLY_OFF" | "LEAVE" | "COMPOFF" | "HOLIDAY";

// employeeId -> date (YYYY-MM-DD) -> status
export type Roster = Record<string, Record<string, DayStatus>>;