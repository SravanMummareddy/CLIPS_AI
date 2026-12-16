// "The War Australia Lost to Birds": timeline of our 66 s Emu War short (Western Australia, 1932), timed to the
// voice (stories/emu-war/voice/words.json). Shots, camera keys (same grammar as the bridge short: cuts on big jumps,
// smootherstep glides, every hold creeps in, flip-kicks on impacts), the army truck's path, lens blur per beat.
// Map (metres, y up, ground y = 0): a dirt road along x (|z| < 3) with wire fences at z = +-4.5; wheat north of it and
// south-west of it; a dry paddock south-east (x > 34) with the dam; the farmyard at x -45..-2 north of the road; the
// army camp at x -120; the city park at x 2000 and Parliament at x -2000 (far beyond the fog of the farm).
export const FPS = 30;
export const TOTAL = 1980;
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;

// ---------------- places ----------------
export const FARMER_AT: V3 = [-12, 0, 9];
export const HOUSE_AT: V3 = [-26, 0, 25];
export const MILL_AT: V3 = [-6.5, 0, 22];
export const TANK_AT: V3 = [-17, 0, 34];
export const CAMP: V3 = [-120, 0, -8.5];
export const DAM: V3 = [90, 0, -62]; export const DAM_R = 15;
export const AMBUSH: V3 = [90, 0, -41.8]; // the dam gun (north bank, pointing -z over the water)
export const HOOK_GUN: V3 = [0.15, 0, -3.1];
export const DAY1_GUN: V3 = [-59.85, 0, -3.4];
export const CASINGS: V3 = [120, 0, -25];
export const FLOCK: V3 = [150, 0, -100];
export const PARK: V3 = [2000, 0, 0];
export const PARL: V3 = [-2000, 0, 0];
export const FINALE: V3 = [40, 0, -1];

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light; sunAz?: number; sunEl?: number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 145, light: "golden" },        // hook: soldiers + machine gun aimed at a field of emus
  { id: 2, a: 145, b: 180, light: "golden" },      // "The birds won." emu in a captured slouch hat
  { id: 3, a: 180, b: 262, light: "day", sunAz: 120 }, // aerial: wheat farms of Western Australia
  { id: 4, a: 262, b: 313, light: "day" },         // the veteran farmer
  { id: 5, a: 313, b: 369, light: "day" },         // twenty thousand emus arrive
  { id: 6, a: 369, b: 405, light: "day" },         // ... and start eating it
  { id: 7, a: 405, b: 459, light: "day" },         // the farmers were ex-soldiers
  { id: 8, a: 459, b: 513, light: "day" },         // asked for machine guns
  { id: 9, a: 513, b: 563, light: "day" },         // the army said yes (the Major)
  { id: 10, a: 563, b: 613, light: "day" },        // set out: the truck on the road
  { id: 11, a: 613, b: 680, light: "day" },        // two guns, ten thousand bullets
  { id: 12, a: 680, b: 766, light: "day" },        // day one: out of range
  { id: 13, a: 766, b: 835, light: "day" },        // ambush at a dam
  { id: 14, a: 835, b: 889, light: "day" },        // a thousand emus walk into it
  { id: 15, a: 889, b: 930, light: "day" },        // the gun jammed
  { id: 16, a: 930, b: 1028, light: "day" },       // gun on a truck: can't keep up
  { id: 17, a: 1028, b: 1082, light: "day" },      // too bumpy to aim
  { id: 18, a: 1082, b: 1152, light: "golden" },   // after a week the army pulled out
  { id: 19, a: 1152, b: 1212, light: "day" },      // second try
  { id: 20, a: 1212, b: 1311, light: "day" },      // ten bullets per emu
  { id: 21, a: 1311, b: 1404, light: "day", sunAz: 140, sunEl: 55 }, // the flock splits into groups
  { id: 22, a: 1404, b: 1442, light: "day" },      // each with a tall lookout
  { id: 23, a: 1442, b: 1499, light: "day" },      // scatter at 50 km/h
  { id: 24, a: 1499, b: 1638, light: "day" },      // chasing pigeons in a park
  { id: 25, a: 1638, b: 1752, light: "day" },      // the bounty
  { id: 26, a: 1752, b: 1858, light: "day", sunAz: 140 }, // Parliament: medals?
  { id: 27, a: 1858, b: 1916, light: "day" },      // the answer
  { id: 28, a: 1916, b: TOTAL, light: "golden" },  // ... it should be the emus
];
export const XFADE: Record<number, number> = { 18: 8, 19: 8, 24: 8, 25: 8, 26: 8, 28: 6 };
export const FLASH_AT = 180;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- the army truck ----------------
/** truck pose in shot id at time t (s): origin on the ground under the middle of the truck, local +x = forward */
export type TruckPose = { vis: boolean; x: number; z: number; yaw: number; y: number; pitch: number; roll: number; speed: number; dist: number };
const bumps = (t: number, k: number) => k * (0.6 * Math.abs(Math.sin(t * 9.1)) + 0.4 * Math.abs(Math.sin(t * 13.7 + 1.3)));
export const CHASE_T0 = 31.0, CHASE_X0 = 50, CHASE_Z = -120, CHASE_V = 10;
export const truckPose = (id: number, t: number): TruckPose => {
  const hid: TruckPose = { vis: false, x: 0, z: 0, yaw: 0, y: 0, pitch: 0, roll: 0, speed: 0, dist: 0 };
  const road = (x: number, dir: 1 | -1, v: number, bk = 0.04): TruckPose =>
    ({ vis: true, x, z: dir > 0 ? -1.3 : 1.3, yaw: dir > 0 ? 0 : Math.PI, y: bumps(t, bk), pitch: 0.01 * Math.sin(t * 7), roll: 0.012 * Math.sin(t * 5.3), speed: v, dist: x * dir });
  switch (id) {
    case 9: return { ...hid, vis: true, x: -126, z: -14, yaw: 0.35 };
    case 10: case 11: return road(-100 + 9 * (t - 18.5), 1, 9);
    case 16: case 17: {
      const x = CHASE_X0 + CHASE_V * (t - CHASE_T0), k = id === 17 ? 0.22 : 0.14;
      return { vis: true, x, z: CHASE_Z, yaw: 0, y: bumps(t, k), pitch: 0.05 * Math.sin(t * 8.3) * (k / 0.14), roll: 0.06 * Math.sin(t * 6.1 + 0.7) * (k / 0.14), speed: CHASE_V, dist: x };
    }
    case 18: return road(-16 - 10 * (t - 36.07), -1, 10);
    case 19: return road(-76 + 9 * (t - 38.37), 1, 9);
    default: return hid;
  }
};
/** a point given in truck-local metres (x forward, y up, z right of the driver... = +z) to world */
export const truckLocal = (p: TruckPose, lx: number, ly: number, lz: number): V3 => {
  const c = Math.cos(p.yaw), s = Math.sin(p.yaw);
  return [p.x + lx * c + lz * s, p.y + ly + lx * Math.sin(p.pitch), p.z - lx * s + lz * c];
};

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mixc = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mixc(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const T = (f: number) => f / FPS;
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });
/** a dolly-push framing that starts creeping at f0 */
const D = (pos: V3, look: V3, fov: number, f0: number, rate = 0.0025, roll = 0, punch = 0, n = 35) => (f: number) => dolly(pos, look, pushK(f, f0, rate, punch, n), { fov, roll });
const Zm = (pos: V3, look: V3, fov: number, f0: number, rate = 0.002, roll = 0, punch = 0, n = 35) => (f: number) => zoom(pos, look, fov, pushK(f, f0, rate, punch, n), { roll });
/** a framing that rides along with the truck (offsets in world axes from the truck origin) */
const ride = (id: number, po: V3, lo: V3, fov: number, f0: number, rate = 0.0015, roll = 0) => (f: number): Shot => {
  const p = truckPose(id, T(f)), base: V3 = [p.x, 0, p.z];
  return dolly([base[0] + po[0], po[1], base[2] + po[2]], [base[0] + lo[0], lo[1], base[2] + lo[2]], pushK(f, f0, rate), { fov, roll });
};
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

export const GROUPS = 6, GROUP_R = 20;
export const groupCentre = (k: number): V3 => { const a = (k / GROUPS) * Math.PI * 2 + 0.3; return [FLOCK[0] + GROUP_R * Math.cos(a), 0, FLOCK[2] + GROUP_R * Math.sin(a)]; };
const G0 = groupCentre(0);

const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: D([2.0, 1.5, 1.7], [0.5, 1.0, -7.5], 42, 0, 0.0025) },
    { f: 71, cut: true, s: D([3.3, 1.22, -2.6], [0, 1.0, -3.0], 38, 71, 0.003, -0.04) },        // "machine guns": side CU, gunner + gun
    { f: 116, cut: true, s: D([0.55, 1.55, -4.7], [0.2, 1.3, -24], 40, 116, 0.0035, 0, 0.006) }, // "birds": the field looks back
  ],
  2: [{ f: 145, s: D([1.15, 1.62, -10.2], [1.0, 1.55, -13], 36, 145, 0.004, 0.04, 0.007, 30) }],
  3: [
    { f: 180, s: Zm([70, 42, -58], [-12, 0, 22], 46, 180, 0.0018) },
    { f: 218, dur: 34, s: Zm([30, 20, -30], [-16, 2, 20], 44, 218, 0.002) },                    // centred on "World War"
  ],
  4: [{ f: 262, s: D([-10.6, 1.55, 3.5], [-12.1, 1.5, 9], 40, 262, 0.0028, 0.03) }],
  5: [
    { f: 313, s: D([45, 2.1, -1.6], [45, 1.6, 30], 46, 313, 0.0025) },
    { f: 340, dur: 26, s: D([44, 1.9, -0.8], [44.5, 1.4, 22], 42, 340, 0.003, -0.04) },          // "emus showed up"
  ],
  6: [{ f: 369, s: D([30.8, 1.7, 0.6], [31.2, 0.75, 12], 38, 369, 0.003, 0.04) }],
  7: [{ f: 405, s: D([20, 1.6, -3.5], [20, 1.35, 3], 42, 405, 0.0025) }],
  8: [
    { f: 459, s: D([20.15, 1.73, 0.85], [20, 1.65, 2.7], 38, 459, 0.002) },
    { f: 476, dur: 22, s: D([20.1, 1.72, 1.15], [20, 1.66, 2.7], 36, 476, 0.002, -0.04, 0.006, 30) }, // punch "machine guns"
  ],
  9: [
    { f: 513, s: D([-119.6, 1.72, -5.4], [-120, 1.62, -8.5], 40, 513, 0.0025) },
    { f: 528, dur: 20, s: D([-119.7, 1.7, -5.9], [-120, 1.66, -8.5], 37, 528, 0.002, 0.04, 0.006, 30) }, // "said yes"
  ],
  10: [{ f: 563, s: ride(10, [5, 2.3, -11.5], [0.5, 1.5, 0], 40, 563, 0.0015) }],
  11: [
    { f: 613, s: ride(11, [-1.0, 2.9, -5.6], [-1.2, 1.85, 0], 40, 613, 0.002, 0.03) },
    { f: 640, dur: 24, s: ride(11, [-2.4, 2.6, -4.0], [-2.5, 2.2, 0.3], 38, 640, 0.003, -0.04) }, // "ten thousand bullets": the crate tower
  ],
  12: [
    { f: 680, s: D([-56.9, 1.6, -0.3], [-60.6, 1.1, -10], 42, 680, 0.0025) },
    { f: 726, cut: true, s: D([-59.15, 1.42, -3.3], [-60.2, 1.0, -40], 38, 726, 0.0025, 0.03) }, // "ran": they run away
  ],
  13: [{ f: 766, s: D([93.6, 1.4, -37.2], [89.6, 1.0, -42], 40, 766, 0.0025, -0.03) }],
  14: [{ f: 835, s: Zm([98, 7.5, -34], [88, 0.4, -70], 44, 835, 0.0025) }],
  15: [{ f: 889, s: D([91.85, 1.22, -40.0], [90.2, 1.0, -41.7], 36, 889, 0.003, 0.04) }],
  16: [
    { f: 930, s: ride(16, [-1, 2.2, -11], [1.2, 1.3, 0], 44, 930, 0.0015) },
    { f: 990, dur: 30, s: ride(16, [6, 2.4, -32], [6, 1.1, 0], 44, 990, 0.0015, 0.03) },        // the gap opens
  ],
  17: [{ f: 1028, s: ride(17, [-3.9, 2.55, -2.9], [-0.8, 2.0, 0], 42, 1028, 0.001) }],
  18: [{ f: 1078, s: D([9, 1.35, 1.6], [-8, 1.2, -0.4], 40, 1078, 0.0016) }],
  19: [{ f: 1148, s: D([-44, 1.95, 2.8], [-62, 1.8, -1.0], 36, 1148, 0.0025) }],
  20: [
    { f: 1212, s: D([120.4, 1.35, -21.5], [120, 1.0, -25], 40, 1212, 0.0022) },
    { f: 1266, dur: 22, s: D([120.3, 1.25, -22.3], [120, 1.0, -25], 38, 1266, 0.002, 0.04, 0.006, 30) }, // "ten bullets"
  ],
  21: [{ f: 1311, s: D(add(FLOCK, [4, 21, 32]), add(FLOCK, [0, 0, -2]), 46, 1311, 0.0015) }],
  22: [{ f: 1404, s: D(add(G0, [-5.8, 1.6, 6.2]), add(G0, [0, 1.7, 0]), 40, 1404, 0.003, -0.03) }],
  23: [{ f: 1442, s: D(add(G0, [-9, 2.2, 10]), add(G0, [0, 1.1, 0]), 46, 1442, 0.0015, 0.04) }],
  24: [
    { f: 1495, s: D(add(PARK, [1.0, 0.85, -6.0]), add(PARK, [1.0, 0.5, 0]), 40, 1495, 0.002) },
    { f: 1582, dur: 30, s: D(add(PARK, [4.5, 1.3, -7.5]), add(PARK, [6.0, 0.5, 1.2]), 42, 1582, 0.002) }, // "the rest are already somewhere else"
  ],
  25: [
    { f: 1634, s: D([-10.9, 1.5, 4.3], [-11.7, 1.3, 8.9], 40, 1634, 0.0025) },
    { f: 1728, dur: 20, s: D([-11.0, 1.45, 5.0], [-11.7, 1.3, 8.9], 38, 1728, 0.002, 0.04) },   // "far better"
  ],
  26: [
    { f: 1748, s: Zm(add(PARL, [3, 3.6, -34]), add(PARL, [0, 6.5, 26]), 46, 1748, 0.002) },
    { f: 1794, cut: true, s: D(add(PARL, [-0.6, 1.66, -5.3]), add(PARL, [-1.0, 1.56, -2.0]), 40, 1794, 0.0025, 0.03) }, // "someone asked"
  ],
  27: [{ f: 1858, s: D(add(PARL, [1.4, 1.7, -5.1]), add(PARL, [1.0, 1.6, -2.2]), 40, 1858, 0.0025, -0.03, 0.006, 30) }],
  28: [
    { f: 1913, s: D(add(FINALE, [0.25, 1.5, 4.4]), add(FINALE, [0, 1.38, 0]), 40, 1913, 0.0025) },
    { f: 1932, dur: 24, s: D(add(FINALE, [0.15, 1.52, 3.3]), add(FINALE, [0, 1.42, 0]), 38, 1932, 0.002, 0.04, 0.006, 30) }, // "the emus"
  ],
};

// impact kicks (flip sign every frame, decay over 7 f): gun jam, the bumpy ride, the scatter
const BUMPY = Array.from({ length: 9 }, (_, i) => [34.3 + i * 0.2, 0.7] as [number, number]);
const KICKS: [number, number][] = [[30.17, 1.2], [48.1, 0.6], [52.15, 0.6], ...BUMPY];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(T(f));
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 8 },                                  // hook: soldiers over the field
  { f: 71, cInf: 13 },                                // gun CU
  { f: 116, cInf: 6, focus: () => [0, 1.4, -16] },    // the field looks back
  { f: 145, cInf: 15 },                               // hat emu CU
  { f: 180, cInf: 0 },                                // aerial
  { f: 262, cInf: 11 },                               // farmer MS
  { f: 313, cInf: 0 },                                // arrival wide
  { f: 369, cInf: 12 },                               // eating MS
  { f: 405, cInf: 9, focus: () => [20, 1.6, 2.6] },   // farmers
  { f: 459, cInf: 14 },                               // farmer CU
  { f: 513, cInf: 12 },                               // Major MS
  { f: 563, cInf: 0 },                                // truck tracking
  { f: 613, cInf: 10 },                               // truck bed
  { f: 680, cInf: 7 },                                // day one
  { f: 726, cInf: 0 },                                // running away
  { f: 766, cInf: 11 },                               // ambush hide
  { f: 835, cInf: 0 },                                // the dam wide
  { f: 889, cInf: 14 },                               // gun jam CU
  { f: 930, cInf: 0 },                                // chase
  { f: 1028, cInf: 8 },                               // onboard
  { f: 1082, cInf: 6 },                               // golden pull-out
  { f: 1152, cInf: 10 },                              // second try
  { f: 1212, cInf: 12 },                              // casings
  { f: 1311, cInf: 0 },                               // flock top
  { f: 1404, cInf: 11 },                              // lookout
  { f: 1442, cInf: 0 },                               // scatter
  { f: 1499, cInf: 7 },                               // park
  { f: 1638, cInf: 11 },                              // bounty
  { f: 1752, cInf: 0 },                               // Parliament wide
  { f: 1794, cInf: 13 },                              // politician 1
  { f: 1858, cInf: 13 },                              // politician 2
  { f: 1916, cInf: 15 },                              // medal emu
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};

/** near framing props (cartoon bushes) inside one shot */
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [
  { a: 262, b: 313, kit: "plant_bushDetailed", pos: [-11.0, 0, 5.4], s: 0.8, yaw: 1.2 },   // farmer: bush bottom-right
];
