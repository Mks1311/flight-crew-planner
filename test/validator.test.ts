import assert from "node:assert/strict";
import { test } from "node:test";
import { validatePlan } from "../src/validator.js";
import type { Plan } from "../src/types.js";
import { timetable } from "./fixtures.js";

const partial: Plan = {
  snapshot: "base", selected: ["first"], uncovered: ["d", "c"], status: "PARTIAL",
};

test("a feasible plan passes even when a better plan exists", () => {
  assert.equal(validatePlan(partial, timetable(), "base"), true);
});

test("the validator accepts complete coverage in either duty order", () => {
  const full = { snapshot: "base", selected: ["last", "first"], uncovered: [], status: "COMPLETE" };
  assert.equal(validatePlan(full, timetable(), "base"), true);
});

test("a previously legal duty fails against a changed timetable", () => {
  const input = timetable();
  input.legs = input.legs.map(leg => leg.id === "a" ? { ...leg, arrive: 11 } : leg);
  assert.equal(validatePlan({ ...partial, snapshot: "delay" }, input, "delay"), false);
});

test("three disjoint duties exceed the crew limit", () => {
  const input = timetable();
  input.proposals = { first: ["a", "b"], second: ["c"], third: ["d"] };
  const plan = {
    snapshot: "base", selected: ["first", "second", "third"], uncovered: [], status: "COMPLETE",
  };
  assert.equal(validatePlan(plan, input, "base"), false);
});

const invalid: Record<string, unknown> = {
  "wrong snapshot": { ...partial, snapshot: "later" },
  "unknown duty": { ...partial, selected: ["missing"] },
  "inherited object key": { ...partial, selected: ["toString"] },
  "duplicate duty": { ...partial, selected: ["first", "first"] },
  "overlapping duties": { ...partial, selected: ["first", "longest"], uncovered: ["d"] },
  "missing uncovered flight": { ...partial, uncovered: ["c"] },
  "extra uncovered flight": { ...partial, uncovered: ["c", "d", "e"] },
  "duplicate uncovered flight": { ...partial, uncovered: ["c", "d", "c"] },
  "covered flight listed as uncovered": { ...partial, uncovered: ["a", "c", "d"] },
  "wrong status": { ...partial, status: "COMPLETE" },
  "missing selected list": { ...partial, selected: undefined },
  "invalid uncovered list": { ...partial, uncovered: "cd" },
  "non-object": null,
};

for (const [reason, plan] of Object.entries(invalid)) {
  test(`rejects a plan with ${reason}`, () => {
    assert.equal(validatePlan(plan, timetable(), "base"), false);
  });
}
