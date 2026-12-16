import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import type { Plan } from "../src/types.js";

function run(...args: string[]) {
  return spawnSync(process.execPath, ["dist/src/cli.js", ...args], { encoding: "utf8" });
}

test("the supplied example produces a complete base and either optimal delayed plan", () => {
  const result = run("examples/input.json");
  assert.equal(result.status, 0, result.stderr);
  const { plans }: { plans: Plan[] } = JSON.parse(result.stdout);
  assert.equal(plans.length, 2);
  const [base, delayed] = plans;
  assert.ok(base && delayed);
  assert.equal(base.snapshot, "base");
  assert.equal(base.status, "COMPLETE");
  assert.deepEqual(base.uncovered, []);
  assert.deepEqual(base.selected.sort(), ["P1", "P4"]);
  assert.equal(delayed.snapshot, "delay-L3");
  assert.equal(delayed.status, "PARTIAL");
  if (delayed.selected.includes("P2")) {
    assert.deepEqual(delayed.selected.sort(), ["P2", "P4"]);
    assert.deepEqual(delayed.uncovered, ["L3"]);
  } else {
    assert.deepEqual(delayed.selected.sort(), ["P3", "P4"]);
    assert.deepEqual(delayed.uncovered, ["L1"]);
  }
});

test("a missing file argument reports usage on stderr", () => {
  const result = run();
  assert.equal(result.status, 1);
  assert.equal(result.stdout, "");
  assert.match(result.stderr, /Usage:/);
});
