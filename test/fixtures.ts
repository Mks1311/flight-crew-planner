import type { Leg, PlannerInput } from "../src/types.js";

export function leg(
  id: string, origin: string, destination: string, depart: number, arrive: number,
): Leg {
  return { id, origin, destination, depart, arrive };
}

export function timetable(): PlannerInput {
  return {
    legs: [
      leg("a", "A", "B", 0, 10),
      leg("b", "B", "C", 25, 35),
      leg("c", "C", "D", 50, 60),
      leg("d", "D", "E", 75, 85),
    ],
    proposals: {
      longest: ["a", "b", "c"],
      first: ["a", "b"],
      last: ["c", "d"],
    },
    updates: [],
  };
}
