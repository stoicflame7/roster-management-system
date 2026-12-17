import { seedData } from "../lib/seed";
import { generateRoster, validateRoster } from "../lib/engine";

const month = "2026-12";
const roster = generateRoster(seedData, month);
const conflicts = validateRoster(seedData, roster, month);

const byKind: Record<string, number> = {};
for (const c of conflicts) byKind[c.kind] = (byKind[c.kind] ?? 0) + 1;
console.log("conflicts:", conflicts.length, byKind);

for (const c of conflicts.slice(0, 6)) {
  console.log(`[${c.severity}] ${c.message}`);
  for (const s of c.suggestions) console.log("   ->", s.text);
}