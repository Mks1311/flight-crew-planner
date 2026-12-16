import { readFileSync } from "node:fs";
import { planDay } from "./planner.js";
import type { PlannerInput } from "./types.js";

const args = process.argv.slice(2);
const path = args[0];
if (args.length !== 1 || !path) {
  console.error("Usage: node dist/src/cli.js <input.json>");
  process.exitCode = 1;
} else {
  try {
    const input: PlannerInput = JSON.parse(readFileSync(path, "utf8"));
    console.log(JSON.stringify(planDay(input), null, 2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
