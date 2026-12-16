import { dutyWait } from "./duty.js";
import type { Plan, Timetable } from "./types.js";

/** Check feasibility and reporting against the supplied snapshot, without optimizing. */
export function validatePlan(
  candidate: unknown,
  timetable: Timetable,
  expectedSnapshot: string,
): candidate is Plan {
  if (!candidate || typeof candidate !== "object") return false;
  const { snapshot, selected, uncovered, status } = candidate as Partial<Plan>;
  if (snapshot !== expectedSnapshot) return false;
  if (!Array.isArray(selected) || selected.length > 2) return false;
  if (!Array.isArray(uncovered)) return false;

  const legs = new Map(timetable.legs.map(leg => [leg.id, leg]));
  const remaining = new Set(legs.keys());

  for (const id of selected) {
    if (typeof id !== "string" || !Object.hasOwn(timetable.proposals, id)) return false;
    const duty = timetable.proposals[id];
    if (!duty || dutyWait(duty, legs) === null) return false;
    for (const legId of duty) {
      // A second removal means that two assignments claim the same flight.
      if (!remaining.delete(legId)) return false;
    }
  }

  if (status !== (remaining.size === 0 ? "COMPLETE" : "PARTIAL")) return false;
  for (const id of uncovered) {
    if (!remaining.delete(id)) return false;
  }
  return remaining.size === 0;
}
