/** Self-check for the sign-in/sign-up limiter. Usage: npm run check:limit */
import assert from "node:assert/strict";
import { burstBlockMinutes as hit } from "../src/lib/burst-limit";

const SEC = 1000;
const MIN = 60 * SEC;
const t = 1_000_000_000;

// Five pass, the sixth starts a 15-minute block that further attempts don't extend.
for (let i = 0; i < 5; i++) assert.equal(hit("a", t + i * SEC), 0);
assert.equal(hit("a", t + 5 * SEC), 15);
assert.equal(hit("a", t + 10 * MIN), 6);
assert.equal(hit("a", t + 5 * SEC + 15 * MIN - 1), 1);
assert.equal(hit("a", t + 5 * SEC + 15 * MIN), 0);

// Other keys are unaffected.
assert.equal(hit("b", t + 5 * SEC), 0);

// The window slides: a burst across a minute boundary is still caught.
for (let i = 0; i < 5; i++) assert.equal(hit("c", t + 50 * SEC + i), 0);
assert.equal(hit("c", t + 70 * SEC), 15);

// Five per minute, sustained, is allowed.
for (let i = 0; i < 50; i++) assert.equal(hit("d", t + i * 12 * SEC), 0);

console.log("burst limit checks passed");
