# Flight crew planner

Choose up to two proposed duties for a day of flights. The planner returns one
plan for the original timetable and a new plan after each timing update.

## Run the example

Use Node.js 20 or newer and npm. From the project root, run

```sh
npm ci
npm start --silent -- examples/input.json
```

The start command compiles the TypeScript first. The CLI writes JSON to stdout
and sends errors to stderr. To save a result for another input file, run

```sh
npm run build
node dist/src/cli.js path/to/input.json > result.json
```

## Run the tests

```sh
npm test
```

This compiles the source and tests, then runs the Node.js test runner. The tests
cover timing boundaries, competing duties, tie-breakers, cumulative updates,
invalid reports and the CLI. Add new cases in `test/*.test.ts`.

## Input

See [examples/input.json](examples/input.json) for a complete input. The CLI
assumes well-formed data as specified in the assignment. Times are integer
minutes after midnight on the same day.

| Field | Contents |
| --- | --- |
| `legs` | Up to 10 flights in any order, each with a unique `id`, `origin`, `destination`, `depart` and `arrive`. |
| `proposals` | Up to 12 duty IDs, each mapped to an ordered list of 1–3 distinct flight IDs. |
| `updates` | Up to 5 changes, each with a unique `name`, a `leg` ID and replacement `depart` and `arrive` times. Changes accumulate in input order. |

Each crew can start anywhere and fly one duty as listed. Connections must
use the same airport and allow at least 15 minutes. Each duty can span at
most 90 minutes from first departure to final arrival, including waits.
A flight can appear only once in a plan.

The planner maximizes covered flights, then minimizes crews, then minimizes
total waiting time between flights within duties. Any remaining tie keeps
the first equally ranked choice encountered.

## Example output

```json
{
  "plans": [
    { "snapshot": "base", "selected": ["P1", "P4"], "uncovered": [], "status": "COMPLETE" },
    { "snapshot": "delay-L3", "selected": ["P2", "P4"], "uncovered": ["L3"], "status": "PARTIAL" }
  ]
}
```

The delay extends P1 from 90 to 95 minutes. P2 and P4 cover four flights.
P3 and P4 would score equally well and leave L1 uncovered instead.
An empty timetable counts as complete.

## Call the planner or validator directly

After `npm run build`, this example runs in an ES module in the project root.

```js
import { readFileSync } from "node:fs";
import { planDay } from "./dist/src/planner.js";
import { validatePlan } from "./dist/src/validator.js";

const input = JSON.parse(readFileSync("examples/input.json", "utf8"));
const { plans } = planDay(input);
console.log(validatePlan(plans[0], input, "base")); // true
```

`planDay(input)` leaves its input unchanged and checks each result before
returning it. To check a supplied plan independently, call
`validatePlan(candidate, timetable, expectedSnapshot)`. Pass the legs and
proposals **as of that snapshot**, with all applicable updates already applied.
The validator returns a boolean. It checks the snapshot label, duty IDs, crew
limit, flight overlap, duty legality, uncovered flights and status. A feasible
plan can pass even if another plan covers more flights.
