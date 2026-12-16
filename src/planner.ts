import { dutyWait } from "./duty.js";
import type { Plan, PlannerInput, Timetable } from "./types.js";
import { validatePlan } from "./validator.js";

interface Duty {
  id: string;
  legs: readonly string[];
  wait: number;
}

interface Choice {
  selected: string[];
  covered: Set<string>;
  wait: number;
}

function isBetter(candidate: Choice, best: Choice): boolean {
  if (candidate.covered.size !== best.covered.size) {
    return candidate.covered.size > best.covered.size;
  }
  if (candidate.selected.length !== best.selected.length) {
    return candidate.selected.length < best.selected.length;
  }
  return candidate.wait < best.wait;
}

function chooseDuties(timetable: Timetable): Choice {
  const legs = new Map(timetable.legs.map(leg => [leg.id, leg]));
  const legal: Duty[] = [];
  for (const [id, ids] of Object.entries(timetable.proposals)) {
    const wait = dutyWait(ids, legs);
    if (wait !== null) legal.push({ id, legs: ids, wait });
  }

  // The empty choice is always feasible. Each new duty can fly alone or
  // alongside one earlier duty, so each unordered pair is visited once.
  let best: Choice = { selected: [], covered: new Set(), wait: 0 };
  for (const [index, duty] of legal.entries()) {
    const covered = new Set(duty.legs);
    const single = { selected: [duty.id], covered, wait: duty.wait };
    if (isBetter(single, best)) best = single;

    for (const other of legal.slice(0, index)) {
      if (other.legs.some(id => covered.has(id))) continue;
      const pair = {
        selected: [other.id, duty.id],
        covered: new Set([...other.legs, ...duty.legs]),
        wait: other.wait + duty.wait,
      };
      if (isBetter(pair, best)) best = pair;
    }
  }
  return best;
}

function planSnapshot(timetable: Timetable, snapshot: string): Plan {
  const { selected, covered } = chooseDuties(timetable);
  const uncovered = timetable.legs.map(leg => leg.id).filter(id => !covered.has(id));
  const plan: Plan = {
    snapshot,
    selected,
    uncovered,
    status: uncovered.length === 0 ? "COMPLETE" : "PARTIAL",
  };
  if (!validatePlan(plan, timetable, snapshot)) {
    throw new Error(`Invalid planner result for snapshot "${snapshot}"`);
  }
  return plan;
}

export function planDay(input: PlannerInput): { plans: Plan[] } {
  const { proposals, updates } = input;
  let legs = input.legs;
  const plans = [planSnapshot({ legs, proposals }, "base")];

  for (const update of updates) {
    legs = legs.map(leg => leg.id === update.leg
      ? { ...leg, depart: update.depart, arrive: update.arrive }
      : leg);
    plans.push(planSnapshot({ legs, proposals }, update.name));
  }
  return { plans };
}
