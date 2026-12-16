import type { Leg } from "./types.js";

const MIN_CONNECTION = 15;
const MAX_DURATION = 90;

/** Return the total connection time in minutes, or null for an illegal duty. */
export function dutyWait(
  ids: readonly string[],
  legs: ReadonlyMap<string, Leg>,
): number | null {
  if (ids.length < 1 || ids.length > 3) return null;

  let start: number | undefined;
  let previous: Leg | undefined;
  let wait = 0;

  for (const id of ids) {
    const leg = legs.get(id);
    if (!leg) return null;

    start ??= leg.depart;
    if (leg.arrive - start > MAX_DURATION) return null;

    if (previous) {
      const connection = leg.depart - previous.arrive;
      if (previous.destination !== leg.origin || connection < MIN_CONNECTION) {
        return null;
      }
      wait += connection;
    }
    previous = leg;
  }

  return wait;
}
