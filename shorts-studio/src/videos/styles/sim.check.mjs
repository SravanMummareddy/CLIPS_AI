// node src/videos/styles/sim.check.mjs : fails if solid blocks sink into each other or the run is not repeatable
import assert from "node:assert";
import { simulate, FLOOR } from "./sim.ts";
const a = simulate(170), b = simulate(170);
console.log("deepest overlap", a.worst.toFixed(2), "px");
assert(a.worst < 8, "blocks overlap visibly");
assert.deepStrictEqual(a.out, b.out);
for (const p of a.out.at(-1)) assert(p.y < FLOOR && p.x > 0 && p.x < 1920, `block ${p.id} left the stage`);
const tilt = (f) => a.out[f][0].a; console.log("plank angle (deg) at f40, f85:", (tilt(40) * 57.3).toFixed(1), (tilt(85) * 57.3).toFixed(1));
assert(tilt(40) < -0.05 && tilt(85) > 0.05, "pounds should tip it left, then kilos right");
