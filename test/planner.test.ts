import assert from "node:assert/strict";
import { test } from "node:test";
import { planDay } from "../src/planner.js";
import type { PlannerInput } from "../src/types.js";
import { leg, timetable } from "./fixtures.js";

function base(input: PlannerInput) {
  const [plan] = planDay(input).plans;
  assert.ok(plan);
  return plan;
}

test("two shorter duties cover four flights where the longest first covers three", () => {
  const plan = base(timetable());
  assert.deepEqual(plan.selected.sort(), ["first", "last"]);
  assert.deepEqual(plan.uncovered, []);
  assert.equal(plan.status, "COMPLETE");
});

test("a single crew wins a coverage tie even if two crews would wait less", () => {
  const input = timetable();
  input.proposals = { one: ["a"], two: ["b"], combined: ["a", "b"] };
  assert.deepEqual(base(input).selected, ["combined"]);
});

test("total connection time breaks a tie on coverage and crew count", () => {
  const input: PlannerInput = {
    legs: [
      leg("a", "A", "B", 0, 10),
      leg("b", "B", "C", 25, 35),
      leg("c", "C", "D", 60, 70),
      leg("x", "X", "Y", 0, 10),
    ],
    proposals: { slower: ["b", "c"], faster: ["a", "b"], separate: ["x"] },
    updates: [],
  };
  const plan = base(input);
  assert.deepEqual(plan.selected.sort(), ["faster", "separate"]);
  assert.deepEqual(plan.uncovered, ["c"]);
});

test("a duty can have exactly 15 minutes between legs and span exactly 90 minutes", () => {
  const input: PlannerInput = {
    legs: [leg("b", "B", "C", 45, 105), leg("a", "A", "B", 15, 30)],
    proposals: { exact: ["a", "b"] },
    updates: [],
  };
  assert.deepEqual(base(input).selected, ["exact"]);
});

test("a 14-minute connection, mismatched airports and reversed legs are illegal", () => {
  const input: PlannerInput = {
    legs: [
      leg("a", "A", "B", 0, 10),
      leg("b", "B", "C", 24, 35),
      leg("c", "C", "D", 50, 60),
    ],
    proposals: { tooShort: ["a", "b"], wrongAirport: ["a", "c"], reversed: ["c", "b"] },
    updates: [],
  };
  assert.deepEqual(base(input).selected, []);
});

test("the 90-minute limit applies to single flights too", () => {
  const input: PlannerInput = {
    legs: [leg("a", "A", "B", 10, 100), leg("b", "A", "B", 10, 101)],
    proposals: { exact: ["a"], tooLong: ["b"] },
    updates: [],
  };
  assert.deepEqual(base(input), {
    snapshot: "base", selected: ["exact"], uncovered: ["b"], status: "PARTIAL",
  });
});

test("updates accumulate, can restore a duty, and leave the original timetable intact", () => {
  const input = timetable();
  input.updates = [
    { name: "late-a", leg: "a", depart: 0, arrive: 11 },
    { name: "late-d", leg: "d", depart: 74, arrive: 85 },
    { name: "restore-a", leg: "a", depart: 0, arrive: 10 },
  ];
  const original = structuredClone(input);
  const { plans } = planDay(input);
  assert.deepEqual(plans.map(p => [p.snapshot, p.selected.sort()]), [
    ["base", ["first", "last"]],
    ["late-a", ["last"]],
    ["late-d", []],
    ["restore-a", ["longest"]],
  ]);
  assert.deepEqual(input, original);
});

test("a change in waiting time can switch the winner while both duties remain legal", () => {
  const input: PlannerInput = {
    legs: [
      leg("a", "A", "B", 0, 10),
      leg("b", "B", "C", 25, 35),
      leg("c", "C", "D", 55, 65),
    ],
    proposals: { early: ["a", "b"], late: ["b", "c"] },
    updates: [{ name: "later-departure", leg: "b", depart: 31, arrive: 35 }],
  };
  const { plans } = planDay(input);
  assert.deepEqual(plans.map(p => p.selected), [["early"], ["late"]]);
  assert.deepEqual(plans.map(p => p.uncovered), [["c"], ["a"]]);
});

test("the planner enforces the two-crew limit", () => {
  const input = timetable();
  input.proposals = { one: ["a"], two: ["b"], three: ["c"], four: ["d"] };
  const plan = base(input);
  assert.equal(plan.selected.length, 2);
  assert.equal(plan.uncovered.length, 2);
});

test("an empty timetable is complete", () => {
  assert.deepEqual(base({ legs: [], proposals: {}, updates: [] }), {
    snapshot: "base", selected: [], uncovered: [], status: "COMPLETE",
  });
});

test("when there are no proposals every flight is uncovered", () => {
  const input = timetable();
  input.proposals = {};
  const plan = base(input);
  assert.equal(plan.status, "PARTIAL");
  assert.deepEqual(plan.uncovered.sort(), ["a", "b", "c", "d"]);
});
