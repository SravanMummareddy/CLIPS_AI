// The Emu War cast as lit flat cards in the 3D world (same machinery as the bridge short): a canvas pool keyed by
// drawing, yaw-only billboards shaded by cardShade(), contact blobs, unlit effect cards, all on the NOINK layer.
// stage(id, t, cam) returns every card of shot `id` at time t: soldiers, the Major, farmers, politicians, a kid,
// emus (herds, runners, the lookout, the hat and medal emus), pigeons and the bounty sack.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, digger, farmer, MAJOR, KID, POLITICIAN, POLITICIAN2, fxBurst, fxPuff, fxContact, fxShadow, fxStars, Outfit, Expr, FrontOpts, SideOpts } from "./toon";
import { drawEmu, drawPigeon, drawSack, EmuExpr, EmuMode } from "./emudraw";
import {
  FPS, SHOTS, V3, clamp01, smooth, truckPose, truckLocal, TruckPose, FARMER_AT, CAMP, AMBUSH, HOOK_GUN, DAY1_GUN, CASINGS, FLOCK, GROUPS,
  groupCentre, PARK, PARL, FINALE, CHASE_T0, CHASE_X0, CHASE_Z, CHASE_V, DAM, DAM_R,
} from "./story";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216;
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);
export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false;
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false;
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    } else { this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0; }
  }
}

// ---------------- placements ----------------
export type Place = { key: string; draw: (p: Pen) => void; x: number; y: number; z: number; scale?: number; mirror?: boolean; yaw?: number; roll?: number; size?: [number, number, number] };
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean };
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun: THREE.Vector3 };
export type Stage = { places: Place[]; fx: FxPlace[] };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : d < 45 ? [240, 400, 0.4] : [150, 250, 0.25];
const tmp = new THREE.Vector3();
let SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
let LNAME: "day" | "golden" = "day";
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};
/** side view + mirroring for something at (x, z) facing / moving along (dx, dz) */
const viewOf = (cam: CamInfo, x: number, z: number, dx: number, dz: number) => {
  const tx = cam.pos.x - x, tz = cam.pos.z - z, tl = Math.hypot(tx, tz) || 1, dl = Math.hypot(dx, dz) || 1;
  const c = (tx * dx + tz * dz) / (tl * dl);
  return { side: c < 0.57, mirror: (dx * cam.right.x + dz * cam.right.z) < 0 };
};
const LEAD = 2 / FPS;
const LID = [0.5, 1, 1, 0.5];
const lidAt = (t: number, i: number) => {
  const f = Math.round(t * FPS);
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 600; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13));
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

// ---- ground shadows (multiply blobs) ----
const CONTACT: Record<"day" | "golden", [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h;
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c, w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc, w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};

// ---------------- people ----------------
type Who = { i: number; o: Outfit; okey: string };
type PersonOpts = { side?: boolean; dir?: [number, number]; fo?: FrontOpts; so?: SideOpts; scale?: number; shadow?: boolean; roll?: number; y?: number };
const person = (out: Stage, cam: CamInfo, t: number, who: Who, x: number, z: number, o: PersonOpts = {}) => {
  const y = o.y ?? 0, scale = o.scale ?? 1;
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const v = o.dir ? viewOf(cam, x, z, o.dir[0], o.dir[1]) : { side: false, mirror: false };
  const side = o.side ?? v.side, mirror = side && v.mirror;
  const light = light2D(cam, mirror), seed = ((who.i * 5 + 3) % 7) + 1, blink = lidAt(t, who.i);
  const f2: FrontOpts = { blink, ...o.fo, light, seed }, s2: SideOpts = { blink, ...o.so, light, seed };
  const key = side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  out.places.push({ key, x, y, z, scale, mirror, roll: o.roll, size: [w, h, k], draw: (p) => (side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)) });
  if (o.shadow !== false) blob(out, x, y, z, scale);
};

// ---------------- emus ----------------
type EmuArgs = { mode?: EmuMode; expr?: EmuExpr; phase?: number; dir?: [number, number]; front?: boolean; prop?: null | "hat" | "medal"; scale?: number; headBack?: boolean; chew?: number; shadow?: boolean };
const emu = (out: Stage, cam: CamInfo, t: number, i: number, x: number, z: number, a: EmuArgs = {}) => {
  const scale = a.scale ?? 1, y = 0;
  const d = cam.pos.distanceTo(tmp.set(x, 1.1, z)) / scale;
  const [w, h, k] = tier(d);
  const dir = a.dir ?? [1, 0];
  const v = viewOf(cam, x, z, dir[0], dir[1]);
  const front = a.front ?? !v.side;
  const mirror = !front && v.mirror;
  const light = light2D(cam, mirror), seed = (i % 9) + 1;
  const blink = a.expr === "smug" || a.expr === "proud" ? 0 : lidAt(t, i + 500);
  const o = { view: front ? "front" : "side", mode: a.mode ?? "stand", phase: q(a.phase ?? 0, 24), expr: a.expr ?? "deadpan", blink, light, seed,
    prop: a.prop ?? null, headBack: !!a.headBack, chew: q(a.chew ?? 0, 12) } as const;
  out.places.push({ key: `E|${fkey(o)}`, x, y, z, scale, mirror, size: [w, h, k], draw: (p) => drawEmu(p, o) });
  if (a.shadow !== false) blob(out, x, y, z, 1.25 * scale);
};
/** step phase for a walker covering `speed` m/s with `step` metres per footfall (2 footfalls per cycle) */
const gait = (t: number, speed: number, step: number, off: number) => (((t * speed) / (2 * step) + off) % 1 + 1) % 1;

// ---------------- effects ----------------
const muzzle = (out: Stage, t: number, at: V3, t0: number, t1: number, rate = 9, size = 0.55) => {
  if (t < t0 || t >= t1) return;
  const u = ((t - t0) * rate) % 1;
  if (u > 0.45) return;
  const s = q(u / 0.45, 10);
  out.fx.push({ key: `flash${s}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, s, "#ffe27a", 8, 30, 210), x: at[0], y: at[1], z: at[2], w: size, h: size });
};
const puff = (out: Stage, t: number, at: V3, t0: number, dur = 0.8, size = 1.2) => {
  const u = (t - t0) / dur;
  if (u < 0 || u >= 1) return;
  const s = q(u, 30);
  out.fx.push({ key: `puff${s}`, cw: 300, ch: 300, draw: (p) => fxPuff(p, s), x: at[0], y: at[1] + 0.3 * u, z: at[2], w: size * (1 + 0.6 * u), h: size * (1 + 0.6 * u), soft: true });
};
const dustTrail = (out: Stage, t: number, x: number, z: number, i: number, every = 0.22, life = 0.9, size = 1.3, dx = -1, dz = 0) => {
  for (let n = 0; n < 4; n++) {
    const age = ((t + hh(i, n) * every) % (every * 4)) / life;
    if (age >= 1) continue;
    const s = q(age, 20);
    out.fx.push({ key: `puff${s}`, cw: 300, ch: 300, draw: (p) => fxPuff(p, s), x: x + dx * (0.4 + 2.2 * age), y: 0.25 + 0.4 * age, z: z + dz * (0.4 + 2.2 * age) + (hh(i, n + 5) - 0.5) * 0.6,
      w: size * (0.7 + age), h: size * (0.7 + age), soft: true });
  }
};
const glint = (out: Stage, t: number, at: V3, t0: number, size = 0.22) => {
  const u = (t - t0) / 0.35;
  if (u < 0 || u >= 1) return;
  const s = q(u, 20);
  out.fx.push({ key: `glint${s}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, s, "#fffbe0", 4, 20, 240), x: at[0], y: at[1], z: at[2], w: size, h: size });
};

// ---------------- the truck's riders ----------------
const riders = (out: Stage, cam: CamInfo, t: number, id: number, P: TruckPose, list: { who: Who; l: V3; fo?: FrontOpts; jig?: number }[]) => {
  for (const r of list) {
    const jig = r.jig ?? 0;
    const [x, y, z] = truckLocal(P, r.l[0], r.l[1], r.l[2]);
    const bounce = jig * Math.abs(Math.sin(t * 11 + r.who.i));
    person(out, cam, t, r.who, x, z, { y: y + bounce, side: false, fo: { mode: "stand", ...r.fo }, shadow: false, roll: jig ? 0.12 * jig * Math.sin(t * 9 + r.who.i) : 0 });
  }
};

// ---------------- who is in each shot ----------------
const G = (i: number): Who => ({ i, o: digger(i), okey: `d${i % 4}` });
const MAJ: Who = { i: 99, o: MAJOR, okey: "maj" };
const FARM = (i: number): Who => ({ i: 300 + i, o: farmer(i), okey: `fa${i}` });

/** emus grazing in a rectangle: i0.. seeds, positions stable, heads up from tUp on */
const grazers = (out: Stage, cam: CamInfo, t: number, n: number, i0: number, x0: number, x1: number, z0: number, z1: number, tUp = 1e9, exprUp: EmuExpr = "deadpan") => {
  for (let i = 0; i < n; i++) {
    const x = x0 + (x1 - x0) * hh(i0 + i, 1), z = z0 + (z1 - z0) * hh(i0 + i, 2);
    const up = t >= tUp - LEAD + 0.05 * hh(i, 3);
    const dir: [number, number] = hh(i0 + i, 4) < 0.5 ? [1, 0] : [-1, 0];
    emu(out, cam, t, i0 + i, x, z, up ? { mode: "stand", expr: exprUp, front: true } : { mode: hh(i0 + i, 5) < 0.45 ? "peck" : "stand", dir, chew: t * 2.2 + hh(i, 6), expr: "chew" });
  }
};

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  LNAME = SHOTS[id - 1].light;
  SUN = cam.sun.clone().normalize();
  const P = truckPose(id, t);
  switch (id) {
    case 1: case 2: {
      // the gun team on the road, gun over the fence into the south field; emus graze, then all look up on "birds"
      person(out, cam, t, G(1), 0.0, -2.25, { dir: [0, -1], so: { mode: "push", pose: 0.3, expr: t < 2.4 ? "stern" : "grin" }, fo: { mode: "stand", expr: "stern" } });
      person(out, cam, t, G(2), -1.15, -1.9, { dir: [0, -1], so: { mode: "stand", expr: "neutral" }, fo: { mode: "stand", expr: "neutral" } });
      grazers(out, cam, t, 30, 10, -16, 16, -15, -58, 3.85);
      if (id === 2) emu(out, cam, t, 7, 1.0, -13, { front: true, prop: "hat", expr: "smug", mode: "stand" });
      break;
    }
    case 3: grazers(out, cam, t, 6, 400, 60, 120, 60, 140); break;
    case 4: case 25: {
      const bounty = id === 25;
      person(out, cam, t, FARM(0), FARMER_AT[0], FARMER_AT[2], { fo: { mode: "stand", expr: bounty ? (t > 55.6 ? "laugh" : "grin") : "smile_closed", wave: bounty && t > 56.5 ? q(Math.sin(t * 8), 20) : undefined } });
      if (bounty) {
        const sx = FARMER_AT[0] + 0.85, sz = FARMER_AT[2] - 0.35, pop = smooth((t - (56.58 - LEAD)) / 0.2);
        if (pop > 0) {
          const L = light2D(cam, false);
          out.places.push({ key: `sack|${q(L)}`, x: sx, y: 0, z: sz, scale: 0.85 * pop, size: [480, 800, 0.8], draw: (p) => drawSack(p, L) });
          blob(out, sx, 0, sz, 0.6, 0.8);
        }
        for (let n = 0; n < 4; n++) glint(out, t, [sx + (hh(n, 1) - 0.5) * 0.5, 0.35 + 0.35 * hh(n, 2), sz - 0.2], 57.6 + n * 0.12, 0.3);
      }
      break;
    }
    case 5: {
      // twenty thousand emus: a running front pours across the north field toward the road, then stops to eat
      for (let i = 0; i < 80; i++) {
        const x = 22 + 46 * hh(i, 1), zs = 9 + 30 * hh(i, 2), z0 = zs + 14 + 60 * hh(i, 3), z = Math.max(zs, z0 - 13 * (t - 10.2));
        const arrived = z <= zs;
        emu(out, cam, t, i, x, z, arrived ? { mode: "peck", dir: [hh(i, 4) < 0.5 ? 1 : -1, 0], chew: t * 2.3 + hh(i, 5), expr: "chew" }
          : { mode: "run", dir: [0, -1], phase: gait(t, 13, 1.6, hh(i, 6)), expr: "deadpan" });
        if (!arrived && hh(i, 7) < 0.25) dustTrail(out, t, x, z, i, 0.25, 0.8, 1.2, 0, 1);
      }
      break;
    }
    case 6: grazers(out, cam, t, 16, 600, 27.5, 35, 8.5, 17); break;
    case 7: case 8: {
      grazers(out, cam, t, 14, 700, 14, 27, 9, 24);
      const tm = 14.2 - LEAD;
      [[18.8, 2.45], [20, 2.7], [21.25, 2.4]].forEach(([x, z], k) => {
        const expr: Expr = id === 8 && k === 1 ? (t > 15.95 - LEAD ? "grin" : "stern") : "stern";
        person(out, cam, t, FARM(k), x, z, { fo: { mode: "stand", expr } });
        if (id === 7) glint(out, t, [x - 0.16, 1.27, z - 0.12], tm + 0.07 * k, 0.24);
      });
      break;
    }
    case 9: {
      const nod = t > 17.82 - LEAD && t < 18.6 ? 4 * Math.sin((t - 17.8) * 14) : 0;
      person(out, cam, t, MAJ, CAMP[0], CAMP[2], { fo: { mode: "stand", expr: t > 17.82 - LEAD ? "grin" : "stern", headTilt: nod } });
      person(out, cam, t, G(3), CAMP[0] - 2.6, CAMP[2] - 3.4, { fo: { mode: "stand", expr: "neutral" } });
      person(out, cam, t, G(4), CAMP[0] + 2.4, CAMP[2] - 3.9, { fo: { mode: "stand", expr: "smile" } });
      break;
    }
    case 10: case 11: case 19: {
      const happy = id === 11;
      riders(out, cam, t, id, P, [
        { who: MAJ, l: id === 19 ? [-0.2, 1.15, 0] : [1.2, 0.85, -0.45], fo: id === 19 ? { expr: "stern" } : { expr: "smile", mode: "sit" } },
        { who: G(5), l: [-1.2, 1.15, 0.55], fo: { expr: happy ? "laugh" : "grin" }, jig: 0.02 },
        { who: G(6), l: [-2.0, 1.15, -0.5], fo: { expr: happy ? "grin" : "smile" }, jig: 0.02 },
      ]);
      if (id === 19) grazers(out, cam, t, 8, 800, -90, -40, 10, 30);
      break;
    }
    case 12: {
      const fire0 = 22.6, ranT = 24.32 - LEAD;
      person(out, cam, t, G(1), DAY1_GUN[0] - 0.15, -2.45, { dir: [0, -1], so: { mode: "push", pose: 0.3, expr: t < ranT ? "stern" : "shock" }, fo: { mode: "stand", expr: "stern" } });
      person(out, cam, t, G(2), DAY1_GUN[0] - 1.25, -2.0, { dir: [0, -1], so: { mode: "stand", expr: t < ranT ? "neutral" : "nervous" }, fo: { mode: "stand", expr: "neutral" } });
      muzzle(out, t, [DAY1_GUN[0], 0.82, DAY1_GUN[2] - 0.95], fire0, 23.9);
      for (let i = 0; i < 26; i++) {
        const x = -72 + 24 * hh(i + 50, 1), z0 = -24 - 26 * hh(i + 50, 2), go = t - (24.1 + 0.25 * hh(i, 3));
        const z = go > 0 ? z0 - 13 * go : z0;
        emu(out, cam, t, i + 50, x + (go > 0 ? (hh(i, 4) - 0.5) * 3 * go : 0), z, go > 0 ? { mode: "run", dir: [0, -1], phase: gait(t, 4, 1, hh(i, 5)), expr: "deadpan" }
          : { mode: t > 22.7 ? "stand" : "peck", front: t > 22.7, dir: [1, 0], expr: t > 22.7 ? "alert" : "chew", chew: t * 2 });
        if (go > 0 && hh(i, 7) < 0.3) dustTrail(out, t, x, z, i + 50, 0.24, 0.8, 1.3, 0, 1);
      }
      break;
    }
    case 13: case 14: case 15: {
      const jam = 30.24 - LEAD;
      const gExpr: Expr = id === 15 ? (t < jam ? "stern" : "shock") : "smile";
      person(out, cam, t, G(1), AMBUSH[0] - 0.15, AMBUSH[2] + 1.35, { dir: [0, -1], so: { mode: "push", pose: 0.3, expr: gExpr }, fo: { mode: "stand", expr: gExpr } });
      person(out, cam, t, G(2), AMBUSH[0] - 1.3, AMBUSH[2] + 1.7, { dir: [0, -1], so: { mode: "stand", expr: id === 15 && t > jam ? "nervous" : "grin" }, fo: { mode: "stand", expr: "grin" } });
      person(out, cam, t, MAJ, AMBUSH[0] + 1.35, AMBUSH[2] + 2.3, { dir: [0, -1], so: { mode: "stand", expr: "stern" }, fo: { mode: "stand", expr: "stern" } });
      if (id === 15) {
        muzzle(out, t, [AMBUSH[0], 0.82, AMBUSH[2] - 0.95], 29.66, jam);
        puff(out, t, [AMBUSH[0] - 0.05, 0.95, AMBUSH[2] - 0.2], jam, 0.9, 0.9);
        if (t > jam && t < jam + 1.2) { const u = q(((t - jam) * 0.9) % 1, 30); out.fx.push({ key: `stars${u}`, cw: 420, ch: 210, draw: (p) => fxStars(p, u), x: AMBUSH[0] - 0.1, y: 1.25, z: AMBUSH[2] + 0.1, w: 0.42, h: 0.21 }); }
      }
      // the herd comes down to the far bank and drinks
      if (id !== 15) for (let i = 0; i < 110; i++) {
        const a = Math.PI * (1.15 + 0.7 * hh(i + 900, 1)), rs = DAM_R + 1.2 + 2.5 * hh(i + 900, 2);
        const sx = DAM[0] + rs * Math.cos(a), sz = DAM[2] + rs * Math.sin(a) * 0.9;
        const back = 22 + 30 * hh(i + 900, 3), d = Math.max(0, back - 1.6 * (t - 25.6));
        const x = sx - 0.25 * d * Math.cos(a), z = sz - d;
        emu(out, cam, t, i + 900, x, z, d > 0 ? { mode: "walk", dir: [0, 1], phase: gait(t, 1.6, 0.35, hh(i, 4)), expr: "deadpan" } : { mode: "drink", dir: [hh(i, 5) < 0.5 ? 1 : -1, 0], expr: "deadpan" });
      }
      break;
    }
    case 16: case 17: {
      const gunner: Expr = id === 17 ? (Math.floor(t * 4) % 2 ? "nervous" : "shock") : "stern";
      riders(out, cam, t, id, P, [
        { who: MAJ, l: [1.2, 0.85, -0.45], fo: { expr: "stern", mode: "sit" } },
        { who: G(1), l: [-0.6, 1.15, 0.35], fo: { expr: gunner }, jig: id === 17 ? 0.14 : 0.05 },
        { who: G(2), l: [-1.9, 1.15, -0.45], fo: { expr: id === 17 ? "pained" : "nervous" }, jig: id === 17 ? 0.14 : 0.05 },
      ]);
      dustTrail(out, t, P.x - 3, P.z + 0.9, 1, 0.12, 0.8, 2.2);
      dustTrail(out, t, P.x - 3, P.z - 0.9, 2, 0.12, 0.8, 2.2);
      for (let i = 0; i < 32; i++) {
        const lead = 4 + 8 * hh(i + 1100, 1) + 1.0 * (t - CHASE_T0), x = CHASE_X0 + CHASE_V * (t - CHASE_T0) + lead, z = CHASE_Z + (hh(i + 1100, 2) - 0.5) * 9;
        emu(out, cam, t, i + 1100, x, z, { mode: "run", dir: [1, 0], phase: gait(t, 4.5, 1, hh(i, 3)), expr: hh(i, 4) < 0.3 ? "smug" : "deadpan" });
        if (hh(i, 5) < 0.5) dustTrail(out, t, x, z, i + 1100, 0.22, 0.7, 1.2);
      }
      break;
    }
    case 18: {
      riders(out, cam, t, id, P, [{ who: MAJ, l: [1.2, 0.85, -0.45], fo: { expr: "neutral", mode: "sit" } }, { who: G(5), l: [-1.2, 1.15, 0.5], fo: { expr: "neutral" } }]);
      dustTrail(out, t, P.x + 3, P.z, 3, 0.15, 0.9, 2.4, 1, 0);
      [[-1.5, -2.9], [-4.2, 2.8], [-6.8, -3.0], [0.8, 3.0], [-9.5, 2.7], [-12.5, -2.8]].forEach(([x, z], k) =>
        emu(out, cam, t, 1200 + k, x, z, { front: true, mode: "stand", expr: k % 2 ? "smug" : "deadpan" }));
      break;
    }
    case 20: {
      person(out, cam, t, MAJ, CASINGS[0], CASINGS[2], { y: 0.42, fo: { mode: "sit", expr: t > 42.32 - LEAD ? "pained" : "dazed" }, shadow: false });
      blob(out, CASINGS[0], 0, CASINGS[2], 1.4);
      const ex = 112.5 + 2.0 * (t - 40.5);
      emu(out, cam, t, 1300, ex, CASINGS[2] - 6.5, { mode: "walk", dir: [1, 0], phase: gait(t, 2.0, 0.35, 0), expr: t > 42.2 ? "smug" : "deadpan" });
      break;
    }
    case 21: case 22: case 23: {
      const split = 45.64 - LEAD, scatter = 48.06 - LEAD;
      for (let i = 0; i < 36; i++) {
        const g = i % GROUPS, m = Math.floor(i / GROUPS), C = groupCentre(g);
        const lookout = m === 0;
        const a0 = hh(i + 1400, 1) * Math.PI * 2, r0 = 2 + 6 * hh(i + 1400, 2);
        const sx = FLOCK[0] + r0 * Math.cos(a0), sz = FLOCK[2] + r0 * Math.sin(a0);
        const ga = (m / 5) * Math.PI * 2 + 0.6 * hh(i, 3), gr = lookout ? 0 : 2.0 + 1.6 * hh(i, 4);
        const ex = C[0] + gr * Math.cos(ga), ez = C[2] + gr * Math.sin(ga);
        const u = smooth((t - split) / 1.25);
        let x = sx + (ex - sx) * u, z = sz + (ez - sz) * u;
        const moving = u > 0 && u < 1;
        if (id === 23 && t > scatter && g === 0) {
          const ang = lookout ? 0.9 : ga + 0.4 * hh(i, 6), s = 14 * Math.max(0, t - scatter - 0.06 * m);
          x += s * Math.cos(ang); z += s * Math.sin(ang);
          emu(out, cam, t, i + 1400, x, z, { mode: s > 0 ? "run" : "stand", dir: [Math.cos(ang), Math.sin(ang)], phase: gait(t, 5, 1, hh(i, 7)), expr: "deadpan" });
          if (s > 0) dustTrail(out, t, x, z, i, 0.18, 0.7, 1.3, -Math.cos(ang), -Math.sin(ang));
          continue;
        }
        if (lookout && !moving && u >= 1) {
          emu(out, cam, t, i + 1400, x, z, { mode: "tall", dir: [1, 0], headBack: Math.floor(t * 1.6 + g) % 2 === 1, expr: "alert", scale: 1.08 });
        } else emu(out, cam, t, i + 1400, x, z, moving ? { mode: "walk", dir: [ex - sx, ez - sz], phase: gait(t, 3, 0.5, hh(i, 8)), expr: "deadpan" }
          : { mode: "peck", dir: [hh(i, 9) < 0.5 ? 1 : -1, 0], chew: t * 2 + hh(i, 10), expr: "chew" });
      }
      break;
    }
    case 24: {
      // the kid lunges at the pigeons; they lift off and land again a few metres on, unbothered
      const lunge = 52.04 - LEAD, u = smooth((t - lunge) / 0.38);
      const kx = PARK[0] + 0.1 + 1.2 * u, kz = PARK[2];
      if (t < lunge) person(out, cam, t, { i: 500, o: KID, okey: "kid" }, kx, kz, { dir: [1, 0], scale: 0.75, so: { mode: "stand", expr: "grin" }, fo: { mode: "stand", expr: "grin" } });
      else person(out, cam, t, { i: 500, o: KID, okey: "kid" }, kx, kz, { side: true, dir: [1, 0], scale: 0.75, roll: -1.15 * u, y: 0.2 * Math.sin(Math.PI * u), so: { mode: "push", pose: 1, expr: u < 1 ? "shock" : "dazed" } });
      for (let i = 0; i < 7; i++) {
        const sx = PARK[0] + 1.5 + 1.1 * hh(i, 1), sz = PARK[2] + (hh(i, 2) - 0.5) * 1.4;
        const ex = PARK[0] + 6.0 + 1.5 * hh(i, 3), ez = PARK[2] + 1.0 + (hh(i, 4) - 0.5) * 1.8;
        const go = (t - (lunge + 0.08 + 0.04 * i)) / 0.85, k = clamp01(go);
        const fly = go > 0 && go < 1;
        const x = sx + (ex - sx) * k, z = sz + (ez - sz) * k, y = fly ? 1.4 * Math.sin(Math.PI * k) : 0;
        const L = light2D(cam, false), mode = fly ? "fly" : go >= 1 || hh(i, 5) < 0.5 ? "peck" : "stand";
        const ph = q(fly ? t * 6 : t * 1.3 + hh(i, 6), 12);
        const mir = (ex - sx) * cam.right.x + (ez - sz) * cam.right.z < 0;
        out.places.push({ key: `pig|${mode}|${ph}|${q(L)}|${i % 3}`, x, y, z, scale: 0.42, mirror: mir, size: [480, 800, 0.8], draw: (p) => drawPigeon(p, mode, ph, i % 3 + 1, L) });
        if (!fly) blob(out, x, 0, z, 0.3, 0.7);
      }
      break;
    }
    case 26: case 27: {
      const asking = 59.9 - LEAD;
      person(out, cam, t, { i: 600, o: POLITICIAN2, okey: "pol2" }, PARL[0] - 1.0, PARL[2] - 2.0,
        { fo: { mode: "stand", expr: id === 26 ? "neutral" : "smile", wave: id === 26 && t > asking ? q(0.6 + 0.4 * Math.sin(t * 3), 20) : undefined } });
      person(out, cam, t, { i: 601, o: POLITICIAN, okey: "pol1" }, PARL[0] + 1.0, PARL[2] - 2.2,
        { fo: { mode: "stand", expr: id === 27 ? (t > 63.9 - LEAD ? "smile_closed" : "neutral") : "stern" } });
      break;
    }
    case 28: {
      emu(out, cam, t, 1500, FINALE[0], FINALE[2], { front: true, prop: "medal", expr: t > 64.4 - LEAD ? "proud" : "smug", mode: "stand" });
      glint(out, t, [FINALE[0] + 0.02, 0.85, FINALE[2] + 0.2], 64.45 - LEAD, 0.35);
      for (let i = 0; i < 12; i++) {
        const x = FINALE[0] + (hh(i + 1510, 1) - 0.5) * 16, z = FINALE[2] - 6 - 16 * hh(i + 1510, 2);
        emu(out, cam, t, i + 1510, x, z, { front: true, mode: "stand", expr: i % 3 ? "smug" : "deadpan" });
      }
      break;
    }
  }
  return out;
};
export { FPS };
