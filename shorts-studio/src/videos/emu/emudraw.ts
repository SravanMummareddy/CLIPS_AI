// Our own cartoon emus (and the park pigeons, the bounty sack) on the same 600 x 1000 design canvas as the people
// (soles at y = 975, 1000 units = 2.16 m), drawn with the Pen API: shaggy brown bean body with a feather fringe, long
// blue-grey neck with a feathered collar, small head, flat dark beak, reverse-knee legs with three forward toes.
// Same ink as the people: plum, thick on the side away from the light; deadpan lidded eyes, no catchlights.
import { Pen, INK, mul, shade, thickAngle, blobPts, Blob } from "./toon";

type P2 = [number, number];
const rad = (d: number) => (d * Math.PI) / 180;
const SOLE = 975;
const FEATHER = "#62503f", FEATHER_D = "#3f3229", FEATHER_L = "#8d765c";
const SKINB = "#7f90aa", LEG = "#8a7a69", BEAK = "#3a312d";
const SH: [number, number, number] = [0.66, 0.66, 0.76];

export type EmuExpr = "deadpan" | "smug" | "shock" | "chew" | "alert" | "proud";
export type EmuMode = "stand" | "walk" | "run" | "peck" | "tall" | "drink";
export type EmuOpts = {
  view?: "side" | "front"; mode?: EmuMode; phase?: number; expr?: EmuExpr; blink?: number; light?: number; seed?: number;
  prop?: null | "hat" | "medal"; headBack?: boolean; chew?: number;
};

const rnd = (seed: number, k: number) => { const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const curve = (a: P2, k: P2, b: P2, n = 12): P2[] => {
  const c: P2 = [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2], out: P2[] = [];
  for (let i = 0; i <= n; i++) { const t = i / n, s = 1 - t; out.push([s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]]); }
  return out;
};
/** two-bone leg whose middle joint bends BACKWARD (-x): the emu's "knee" is really its ankle */
const ikBack = (hip: P2, ank: P2, l1: number, l2: number): P2 => {
  const dx = ank[0] - hip[0], dy = ank[1] - hip[1], d = Math.max(1, Math.min(Math.hypot(dx, dy), l1 + l2 - 0.01));
  const A = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))), k = Math.atan2(dy, dx) + A;
  return [hip[0] + l1 * Math.cos(k), hip[1] + l1 * Math.sin(k)];
};

/** shaggy feather ruff around the lower neck: a jagged sleeve along pts, widening toward the body */
const ruff = (p: Pen, pts: P2[], w0: number, w1: number, col: string) => {
  const L: P2[] = [], Rr: P2[] = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let nx = b[1] - a[1], ny = a[0] - b[0];
    const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    const w = (w0 + (w1 - w0) * (i / (n - 1))) * (i % 2 ? 1.16 : 0.92);
    L.push([pts[i][0] + nx * w, pts[i][1] + ny * w]); Rr.push([pts[i][0] - nx * w, pts[i][1] - ny * w]);
  }
  p.poly([...L, ...Rr.reverse()], col, 9);
};
/** shaggy body contour: superellipse bean with a hanging feather fringe on the lower half */
const bodyPts = (cx: number, cy: number, rx: number, ry: number, rot: number, seed: number, n = 110): P2[] => {
  const pts: P2[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
    let r = 1 + 0.012 * Math.cos(3 * t + seed);
    if (s > 0.05) r += 0.075 * s * Math.abs(Math.sin(t * 11 + seed * 0.7)) ** 0.6; // fringe tufts hang down
    const X = Math.sign(c) * Math.abs(c) ** 0.85 * rx * r, Y = Math.sign(s) * Math.abs(s) ** 0.95 * ry * r;
    pts.push([cx + X * Math.cos(rot) - Y * Math.sin(rot), cy + X * Math.sin(rot) + Y * Math.cos(rot)]);
  }
  return pts;
};

const eyeE = (p: Pen, kind: EmuExpr, x: number, y: number, lid: number, k = 1) => {
  if (lid >= 1 && kind !== "smug" && kind !== "proud") { p.stroke([[x - 10 * k, y], [x + 10 * k, y]], 4.5 * k); return; }
  switch (kind) {
    case "shock":
      p.ell(x, y, 13 * k, 13 * k, "#ffffff", 3 * k); p.dot(x + 2 * k, y + 1 * k, 4 * k);
      if (lid > 0) p.stroke([[x - 13 * k, y], [x + 13 * k, y]], 3 * k);
      break;
    case "smug": case "proud": p.arc(x, y + 4 * k, 9 * k, 7 * k, 200, 340, 4.5 * k); break;
    case "alert": p.ell(x, y, 4.6 * k, 6.4 * k, INK, 0); break;
    default: // deadpan / chew: heavy lid over a half pupil
      p.ell(x, y - k, 8 * k, lid > 0 ? 3 * k : 6.5 * k, INK, 0, 0, 180);
      p.stroke([[x - 10.5 * k, y - k], [x + 10.5 * k, y - k]], 4.5 * k);
  }
};

const hatOnHead = (p: Pen, hx: number, hy: number, k: number, side: boolean) => {
  const col = "#8f7a4c", yb = hy - 26 * k;
  p.ell(hx, yb, 62 * k, 9 * k, shade(col, 0.82), 7 * k);
  p.poly([[hx - 34 * k, yb], [hx - 30 * k, yb - 40 * k], [hx + 30 * k, yb - 40 * k], [hx + 34 * k, yb]], col, 7 * k);
  p.poly([[hx - 33 * k, yb - 8 * k], [hx + 33 * k, yb - 8 * k], [hx + 33 * k, yb - 16 * k], [hx - 33 * k, yb - 16 * k]], "#cdb98d", 0);
  p.poly([[hx - 34 * k, yb], [hx - 30 * k, yb - 40 * k], [hx + 30 * k, yb - 40 * k], [hx + 34 * k, yb]], null, 7 * k);
  const s = side ? -1 : -1;
  p.poly([[hx + s * 62 * k, yb + 2 * k], [hx + s * 38 * k, yb + 3 * k], [hx + s * 36 * k, yb - 46 * k], [hx + s * 58 * k, yb - 54 * k]], shade(col, 0.93), 6 * k);
  p.ell(hx + s * 48 * k, yb - 24 * k, 6 * k, 6 * k, "#d9b44a", 2 * k);
};

const medalOn = (p: Pen, x: number, y: number, k = 1) => {
  p.poly([[x - 30 * k, y - 40 * k], [x - 10 * k, y - 40 * k], [x + 2 * k, y + 6 * k], [x - 8 * k, y + 8 * k]], "#c43b3b", 4 * k);
  p.poly([[x + 30 * k, y - 40 * k], [x + 10 * k, y - 40 * k], [x - 2 * k, y + 6 * k], [x + 8 * k, y + 8 * k]], "#2f5fa8", 4 * k);
  p.ell(x, y + 26 * k, 24 * k, 24 * k, "#f0c64e", 5 * k);
  p.ell(x, y + 26 * k, 13 * k, 13 * k, null, 3 * k);
};

/** the emu, facing screen-right (side) or the camera (front) */
export const drawEmu = (p: Pen, o: EmuOpts) => {
  const { view = "side", mode = "stand", phase = 0, expr = "deadpan", blink = 0, light = rad(-120), seed = 1, prop = null, headBack = false, chew = 0 } = o;
  const thick = thickAngle(light), ow = 11, two = Math.PI * 2;
  const sz = 0.95 + 0.1 * rnd(seed, 1);
  const g = p.g;
  g.save();
  g.translate(300, SOLE); g.scale(sz, sz); g.translate(-300, -SOLE);
  if (view === "front") { drawFront(p, mode, phase, expr, blink, light, thick, ow, seed, prop, chew); g.restore(); return; }
  // ---- legs ----
  const run = mode === "run", walk = mode === "walk";
  const S = run ? 300 : walk ? 150 : 0, liftH = run ? 150 : 55;
  const bob = run ? 14 * Math.cos(2 * two * phase) : walk ? 5 * Math.cos(2 * two * phase) : 0;
  const hip: P2 = [282, 612 + bob], l1 = 205, l2 = 205;
  const st = (ph: number) => {
    const c = (((phase + ph) % 1) + 1) % 1;
    if (c < 0.5) { const s = c / 0.5; return { x: S / 2 - S * s, h: 0, s, stance: true }; }
    const s = (c - 0.5) / 0.5;
    return { x: -S / 2 + S * s - (S / Math.PI) * Math.sin(two * s), h: liftH * Math.sin(Math.PI * s), s, stance: false };
  };
  const legsDef = S ? [st(0.5), st(0)] : [{ x: -22, h: 0, s: 0, stance: true }, { x: 18, h: 0, s: 0, stance: true }];
  legsDef.forEach((L, i) => {
    const near = i === 1, col = near ? LEG : shade(LEG, 0.78);
    const ank: P2 = [hip[0] + 10 + L.x, SOLE - 14 - L.h];
    const knee = ikBack([hip[0] + (near ? 0 : -14), hip[1]], ank, l1, l2);
    p.line([[hip[0] + (near ? 0 : -14), hip[1]], knee, ank], col, 22);
    const toe = L.stance ? 0 : rad(40 * Math.sin(Math.PI * L.s));
    for (const a of [-14, 2, 18]) {
      const aa = rad(a) + toe;
      p.line([ank, [ank[0] + 46 * Math.cos(aa), ank[1] + 12 + 46 * Math.sin(aa) * 0.4]], col, 10);
    }
  });
  const tilt = run ? rad(-12) : walk ? rad(-5) : mode === "peck" || mode === "drink" ? rad(-14) : mode === "tall" ? rad(6) : rad(-8);
  const bc: P2 = [262, 545 + bob];
  // ---- neck + head ----
  const base: P2 = [bc[0] + 118 * Math.cos(tilt) + 40 * Math.sin(tilt), bc[1] - 70 + 118 * Math.sin(tilt)];
  const chewB = chew ? 6 * Math.sin(chew * two) : 0;
  let mid: P2, head: P2;
  switch (mode) {
    case "run": mid = [base[0] + 80, base[1] - 120]; head = [base[0] + 140, base[1] - 230]; break;
    case "peck": mid = [base[0] + 115, base[1] + 30]; head = [base[0] + 155, SOLE - 300 + chewB]; break; // ears at the top of the wheat (~0.65 m)
    case "drink": mid = [base[0] + 110, base[1] + 70]; head = [base[0] + 140, SOLE - 40]; break;
    case "tall": mid = [base[0] + 30, base[1] - 210]; head = [base[0] + 50, base[1] - 400]; break;
    default: mid = [base[0] + 40, base[1] - 150]; head = [base[0] + 60, base[1] - 290 + chewB];
  }
  const neck = curve(base, mid, head);
  p.line(neck, SKINB, 34);
  ruff(p, neck.slice(0, 6).reverse(), 15, 34, FEATHER);
  // ---- body, tilted about the hip (runs lean forward) ----
  const bp = bodyPts(bc[0], bc[1], 168, 112, tilt, seed);
  p.gradFill(bp, FEATHER, mul(FEATHER, SH), light, 0.25);
  p.clip(bp, () => {
    for (let k = 0; k < 26; k++) {
      const x = bc[0] - 150 + 300 * rnd(seed, 30 + k), y = bc[1] - 80 + 170 * rnd(seed, 60 + k), l = 26 + 30 * rnd(seed, 90 + k);
      p.stroke([[x, y], [x - l * 0.7, y + l * 0.55]], 5, k % 3 ? FEATHER_D : FEATHER_L);
    }
  });
  p.inkRing(bp, ow, thick);
  const hb: Blob = { a: 46, b: 37, nTop: 2.0, nBot: 2.2, egg: -0.05, asym: 0.05, rot: mode === "peck" || mode === "drink" ? rad(20) : 0, noise: 0.01, seed: seed + 3 };
  const hx = head[0], hy = head[1];
  const fl = headBack ? -1 : 1;
  const hp = blobPts(hx, hy, hb);
  p.shadedFill(hp, SKINB, mul(SKINB, SH), light, 46);
  p.clip(hp, () => p.ell(hx - 4 * fl, hy - 30, 52, 26, FEATHER_D, 0)); // dark crown
  p.inkRing(hp, 9, thick);
  // beak: flat, wide, slightly hooked; opens to chew / gasp
  const open = expr === "shock" ? 14 : expr === "chew" ? 8 * Math.max(0, Math.sin(chew * two)) : 0;
  const bx = hx + 38 * fl;
  p.poly([[bx, hy - 2], [bx + 50 * fl, hy + 6], [bx + 54 * fl, hy + 11], [bx, hy + 12]], BEAK, 6);
  if (open) p.poly([[bx, hy + 12], [bx + 44 * fl, hy + 14 + open], [bx, hy + 18 + open * 0.6]], mul(BEAK, [1.3, 1.2, 1.2]), 6);
  p.dot(bx + 30 * fl, hy + 4, 3.2, "#1a1412");
  eyeE(p, expr, hx + 10 * fl, hy - 6, blink, 1.25);
  if (expr === "deadpan" || expr === "chew") p.stroke([[hx - 6 * fl, hy - 20], [hx + 24 * fl, hy - 18]], 4); // flat brow ridge
  if (expr === "shock") p.arc(hx + 10 * fl, hy - 28, 12, 4, 200, 340, 4);
  if (prop === "hat") hatOnHead(p, hx, hy, 0.8, true);
  if (prop === "medal") medalOn(p, base[0] - 10, base[1] + 40, 0.9);
  g.restore();
};

const drawFront = (p: Pen, mode: EmuMode, phase: number, expr: EmuExpr, blink: number, light: number, thick: number, ow: number, seed: number,
  prop: EmuOpts["prop"], chew: number) => {
  const two = Math.PI * 2, bob = mode === "run" ? 12 * Math.cos(2 * two * phase) : mode === "walk" ? 4 * Math.cos(2 * two * phase) : 0;
  for (const side of [-1, 1]) {
    const up = mode === "run" || mode === "walk" ? Math.max(0, Math.sin(two * (phase + (side > 0 ? 0.5 : 0)))) * (mode === "run" ? 90 : 35) : 0;
    const hip: P2 = [300 + side * 40, 640 + bob], ank: P2 = [300 + side * 52, SOLE - 16 - up];
    p.line([hip, [300 + side * 62, 800 - up * 0.5], ank], side > 0 ? LEG : shade(LEG, 0.85), 22);
    for (const a of [-1, 0, 1]) p.line([ank, [ank[0] + a * 26 + side * 6, ank[1] + 18]], LEG, 10);
  }
  const chewB = chew ? 5 * Math.sin(chew * two) : 0;
  const tall = mode === "tall" ? 110 : 0;
  const base: P2 = [300, 470 + bob], head: P2 = [300, 215 + bob - tall + chewB];
  p.line([base, [302, (base[1] + head[1]) / 2], head], SKINB, 38);
  ruff(p, [[300, base[1] - 105], [300, base[1] - 60], [300, base[1] - 20], [301, base[1] + 20], [300, base[1] + 50]], 22, 70, FEATHER);
  const bp = bodyPts(300, 560 + bob, 150, 122, 0, seed);
  p.gradFill(bp, FEATHER, mul(FEATHER, SH), light, 0.25);
  p.clip(bp, () => {
    for (let k = 0; k < 24; k++) {
      const x = 170 + 260 * rnd(seed, 30 + k), y = 470 + 180 * rnd(seed, 60 + k), l = 24 + 26 * rnd(seed, 90 + k), s = x < 300 ? -1 : 1;
      p.stroke([[x, y], [x + s * l * 0.4, y + l * 0.8]], 5, k % 3 ? FEATHER_D : FEATHER_L);
    }
  });
  p.inkRing(bp, ow, thick);
  const hb: Blob = { a: 52, b: 44, nTop: 2.0, nBot: 2.3, egg: -0.08, asym: 0, rot: rad(4 * (rnd(seed, 5) - 0.5)), noise: 0.01, seed: seed + 3 };
  const [hx, hy] = head, hp = blobPts(hx, hy, hb);
  p.shadedFill(hp, SKINB, mul(SKINB, SH), light, 52);
  p.clip(hp, () => p.ell(hx, hy - 36, 60, 28, FEATHER_D, 0));
  p.inkRing(hp, 9, thick);
  for (const s of [-1, 1]) eyeE(p, expr, hx + s * 22, hy - 6, blink, 1.25);
  if (expr === "deadpan" || expr === "chew") for (const s of [-1, 1]) p.stroke([[hx + s * 10, hy - 22], [hx + s * 36, hy - 20]], 4);
  if (expr === "shock") for (const s of [-1, 1]) p.arc(hx + s * 22, hy - 28, 12, 4, 200, 340, 4);
  // beak seen head-on: a wide flat bill below the eyes, opening to chew / gasp
  const open = expr === "shock" ? 14 : expr === "chew" ? 8 * Math.max(0, Math.sin(chew * two)) : 0;
  // bill seen head-on: a short rounded wedge below the eyes with a pale gape line
  p.poly([[hx - 23, hy + 8], [hx + 23, hy + 8], [hx + 17, hy + 30], [hx + 6, hy + 40 + open], [hx - 6, hy + 40 + open], [hx - 17, hy + 30]], BEAK, 6);
  if (open) p.poly([[hx - 13, hy + 24], [hx + 13, hy + 24], [hx + 5, hy + 30 + open], [hx - 5, hy + 30 + open]], "#5a1e28", 3);
  else p.arc(hx, hy + (expr === "smug" || expr === "proud" ? 18 : 24), 15, expr === "smug" || expr === "proud" ? 7 : 2, expr === "smug" || expr === "proud" ? 20 : 0, expr === "smug" || expr === "proud" ? 160 : 180, 3, "#8a7a70");
  if (prop === "hat") hatOnHead(p, hx, hy - 6, 1.05, false);
  if (prop === "medal") medalOn(p, 300, 500 + bob, 1.15);
};

// ---------------- pigeons ----------------
export type PigeonMode = "stand" | "peck" | "fly";
/** a park pigeon facing screen-right, drawn small at the bottom of the 600 x 1000 canvas (place it at ~0.55 scale) */
export const drawPigeon = (p: Pen, mode: PigeonMode, phase: number, seed: number, light: number) => {
  const thick = thickAngle(light), two = Math.PI * 2, G = "#9097a6", GD = "#6b7282";
  const fly = mode === "fly", y0 = fly ? 820 : 880;
  if (!fly) for (const dx of [-14, 12]) p.line([[300 + dx, 930], [300 + dx + 4, 968]], "#d8848a", 9);
  else p.line([[270, 905], [230, 930]], "#d8848a", 8);
  const bp: P2[] = blobPts(300, y0, { a: 120, b: 66, nTop: 2.1, nBot: 2.4, egg: 0, asym: 0.08, rot: fly ? rad(-6) : rad(-14), noise: 0.006, seed });
  p.poly([[190, y0 - 6], [110, y0 + 8], [118, y0 + 36], [196, y0 + 24]], GD, 8); // tail
  p.gradFill(bp, G, mul(G, SH), light, 0.3);
  p.clip(bp, () => { p.stroke([[250, y0 - 10], [300, y0 + 2]], 9, GD); p.stroke([[236, y0 + 14], [292, y0 + 26]], 9, GD); });
  p.inkRing(bp, 9, thick);
  const pk = mode === "peck" ? 0.5 + 0.5 * Math.sin(phase * two) : 0;
  const hx = 395 + 25 * pk, hy = y0 - 62 + 95 * pk;
  p.line([[360, y0 - 20], [hx - 6, hy + 10]], "#6d8f80", 44);
  p.ell(hx, hy, 40, 36, G, 8);
  p.poly([[hx + 34, hy + 2], [hx + 62, hy + 10], [hx + 34, hy + 16]], "#c98a52", 5);
  p.dot(hx + 12, hy - 6, 6);
  if (fly) {
    const w = Math.sin(phase * two), tip: P2 = [250, y0 - 40 - 200 * w], tip2: P2 = [300, y0 - 30 - 170 * w];
    p.poly([[230, y0 - 20], tip, tip2, [330, y0 - 10]], GD, 8);
  } else p.poly([[220, y0 - 30], [330, y0 - 40], [350, y0 - 8], [240, y0 + 4]], GD, 7);
};

// ---------------- the bounty sack ----------------
export const drawSack = (p: Pen, light: number) => {
  const thick = thickAngle(light), S = "#c9a36a";
  for (const [x, y] of [[180, 962], [215, 968], [420, 960], [455, 966], [390, 970]] as P2[]) p.ell(x, y, 26, 11, "#f0c64e", 6);
  const bp = blobPts(300, 820, { a: 130, b: 150, nTop: 2.8, nBot: 2.2, egg: 0.25, asym: 0.03, rot: 0, noise: 0.015, seed: 4 });
  p.gradFill(bp, S, mul(S, SH), light, 0.3);
  p.inkRing(bp, 11, thick);
  p.poly([[262, 690], [338, 690], [350, 655], [250, 655]], S, 9);
  p.stroke([[248, 692], [352, 692]], 14, "#7a4b2a");
  for (const [x, y] of [[290, 640], [318, 628], [270, 630]] as P2[]) p.ell(x, y, 24, 10, "#f0c64e", 6);
};
