import { seedData } from "../lib/seed";
import { applyLeaves, generateRoster, validateRoster } from "../lib/engine";

const month = "2026-12";
const base = generateRoster(seedData, month);
const pid = "b5-cs"; // Ember Candles CS
const date = "2026-12-09";
const who = (role: "primary" | "backup") =>
  seedData.assignments.find((a) => a.processId === pid && a.role === role)!.employeeId;

const run = (title: string, ids: string[]) => {
  const data = {
    ...seedData,
    leaves: [
      ...seedData.leaves,
      ...ids.map((employeeId, i) => ({ id: `x${i}`, employeeId, date, type: "LEAVE" as const })),
    ],
  };
  const roster = applyLeaves(data, base);
  const found = validateRoster(data, roster, month).filter(
    (c) => c.date === date && (c.kind === "NO_COVERAGE" || c.kind === "UNDERSTAFFED"),
  );
  console.log(`\n${title}: ${found.length} coverage conflict(s) on ${date}`);
  for (const c of found) {
    console.log(`  [${c.severity}] ${c.message}`);
    for (const s of c.suggestions) console.log("     ->", s.text);
  }
};

run("1) Owner on leave", [who("primary")]);
run("2) Owner AND backup on leave", [who("primary"), who("backup")]);
