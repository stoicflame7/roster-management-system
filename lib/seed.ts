import type {
  AppData,
  Assignment,
  Brand,
  CalendarType,
  Employee,
  Pod,
  Process,
  Weekday,
} from "./types";

const NAMES = [
  "Aarav", "Priya", "Rohit", "Sneha", "Karan", "Meera", "Vikram", "Anjali", "Rahul",
  "Pooja", "Arjun", "Neha", "Siddharth", "Kavya", "Imran", "Divya", "Nikhil", "Isha",
  "Manish", "Tanvi", "Aditya", "Riya", "Sahil", "Shreya", "Varun", "Ananya", "Deepak",
  "Nisha", "Harsh", "Simran", "Yash", "Komal", "Tarun", "Bhavna",
];

const pods: Pod[] = [];
const employees: Employee[] = [];
const brands: Brand[] = [];
const processes: Process[] = [];
const assignments: Assignment[] = [];

const addEmployee = (podId: string, role: Employee["role"]): string => {
  const id = `e${employees.length + 1}`;
  employees.push({
    id,
    name: NAMES[employees.length % NAMES.length],
    podId,
    role,
    preferredOffDay: ((employees.length * 3) % 7) as Weekday,
  });
  return id;
};

type ProcSpec = {
  name: string;
  calendar: CalendarType;
  minStaff?: number;
  minStaffByWeekday?: Process["minStaffByWeekday"];
  staff: string[];
  backups?: string[];
};

const addBrand = (name: string, podId: string, specs: ProcSpec[]) => {
  const brandId = `b${brands.length + 1}`;
  brands.push({ id: brandId, name, podId });
  for (const s of specs) {
    const processId = `${brandId}-${s.name.toLowerCase()}`;
    processes.push({
      id: processId,
      brandId,
      name: s.name,
      calendar: s.calendar,
      minStaff: s.minStaff ?? 1,
      minStaffByWeekday: s.minStaffByWeekday,
    });
    for (const employeeId of s.staff) {
      assignments.push({ id: `a${assignments.length + 1}`, employeeId, processId, role: "primary" });
    }
    for (const employeeId of s.backups ?? []) {
      assignments.push({ id: `a${assignments.length + 1}`, employeeId, processId, role: "backup" });
    }
  }
};

// 4 pods, each with a lead
for (let i = 1; i <= 4; i++) {
  const leadId = addEmployee(`p${i}`, "lead");
  pods.push({ id: `p${i}`, name: `Pod ${i}`, leadId });
}

// 5 floaters: backup cover for any single-owner brand that runs 7 days a week
const floaters = Array.from({ length: 5 }, (_, k) => addEmployee(`p${(k % 4) + 1}`, "floater"));
let coverIdx = 0;

// 18 single-resource brands (one employee handles every process of the brand)
const CAL: CalendarType[] = ["ALL_365", "DAILY_EXCEPT_HOLIDAYS", "NO_SUNDAYS_HOLIDAYS"];
const SINGLE_BRANDS = [
  "Aurelia Skincare", "Brewline Coffee", "Cobalt Denim", "Dune Footwear", "Ember Candles",
  "Fjord Outdoors", "Glow Naturals", "Harbor Home", "Indigo Threads", "Juniper Tea",
  "Kinfolk Kids", "Loomwell Rugs", "Meadow Pets", "Nimbus Audio", "Opal Jewels",
  "Pebble Toys", "Quill Stationery", "Riva Activewear",
];

let owner = "";
SINGLE_BRANDS.forEach((name, i) => {
  const podId = i === 1 ? "p1" : `p${(i % 4) + 1}`;
  // brands 1 and 2 share one employee (an employee assigned to multiple brands)
  owner = i === 1 ? owner : addEmployee(podId, "agent");
  const calendar = CAL[i % 3];
  const hasAccProcess = i % 2 === 1;
  // a lone employee can only take a weekly off if every process closes that day
  const runsSevenDays = calendar !== "NO_SUNDAYS_HOLIDAYS" || hasAccProcess;
  const backups = runsSevenDays ? [floaters[coverIdx++ % floaters.length]] : [];
  const specs: ProcSpec[] = [{ name: "CS", calendar, staff: [owner], backups }];
  if (hasAccProcess) specs.push({ name: "ACC", calendar: "DAILY_EXCEPT_HOLIDAYS", staff: [owner], backups });
  addBrand(name, podId, specs);
});

// 4 multi-employee brands
const [n1, n2, n3] = [addEmployee("p1", "agent"), addEmployee("p1", "agent"), addEmployee("p1", "agent")];
addBrand("Nuvora Wellness", "p1", [
  { name: "CS", calendar: "ALL_365", staff: [n1, n2] }, // two employees share one process
  { name: "ACC", calendar: "DAILY_EXCEPT_HOLIDAYS", minStaffByWeekday: { 5: 2 }, staff: [n2, n3] }, // 2 needed on Fridays
  { name: "NDR", calendar: "NO_SUNDAYS_HOLIDAYS", staff: [n3] },
]);

const [k1, k2] = [addEmployee("p2", "agent"), addEmployee("p2", "agent")];
addBrand("Kaisen Apparel", "p2", [
  { name: "CS", calendar: "ALL_365", staff: [k1], backups: [k2] },
  { name: "NDR", calendar: "DAILY_EXCEPT_HOLIDAYS", staff: [k2], backups: [k1] },
]);

const [l1, l2, l3] = [addEmployee("p3", "agent"), addEmployee("p3", "agent"), addEmployee("p3", "agent")];
addBrand("Lumera Beauty", "p3", [
  { name: "CS", calendar: "NO_SUNDAYS_HOLIDAYS", staff: [l1, l2] },
  { name: "ACC", calendar: "DAILY_EXCEPT_HOLIDAYS", staff: [l3], backups: [l1] },
]);

const [o1, o2] = [addEmployee("p4", "agent"), addEmployee("p4", "agent")];
addBrand("Orvane Living", "p4", [{ name: "CS", calendar: "ALL_365", staff: [o1, o2] }]);
const firstOwner = assignments.find((a) => a.processId === "b1-cs")!.employeeId;

export const seedData: AppData = {
  pods,
  employees,
  brands,
  processes,
  assignments,
  holidays: [
    { date: "2026-12-25", name: "Christmas" },
    { date: "2027-01-01", name: "New Year's Day" },
    { date: "2027-01-26", name: "Republic Day" },
  ],
  leaves: [
    { id: "l1", employeeId: firstOwner, date: "2026-12-23", type: "LEAVE" },
    { id: "l2", employeeId: n1, date: "2026-12-28", type: "COMPOFF" },
  ],
};
