// Timing (all from story.json, which the recorded voices produce), colours and shared paper art for the Gimli Glider video.
import React from "react";
import story from "./story.json";
import { FPS, H, JET, Mouth, W, ease, pop, rnd } from "../styles/lib";

export { FPS, H, W, ease, pop, rnd };
export type Who = "narr" | "cap" | "cop" | "crew" | "kid" | "kid2";
type Line = { id: string; who: Who; text: string; at: number; sec: number; env: number[]; words: [string, number, number][] };
export const LINES = story.lines as unknown as Line[];
export const GIMLI_FRAMES = story.frames;
const L = (id: string) => { const l = LINES.find((x) => x.id === id); if (!l) throw new Error("no line " + id); return l; };
/** first / last frame of a spoken line */
export const T = (id: string) => Math.round(L(id).at * FPS);
export const E = (id: string) => Math.round((L(id).at + L(id).sec) * FPS);
/** frame where a word starts (matched on the recording; falls back to its place in the sentence) */
export const at = (id: string, word: string) => {
  const l = L(id), k = word.toLowerCase(), w = l.words.find((x) => x[0].toLowerCase().includes(k));
  return Math.round((l.at + (w ? w[1] : (Math.max(0, l.text.toLowerCase().indexOf(k)) / l.text.length) * l.sec)) * FPS);
};
export const mouthOf = (who: Who, f: number): Mouth => {
  const l = LINES.find((x) => x.who === who && f >= T(x.id) && f < E(x.id));
  if (!l) return { open: 0, shape: "m" };
  const t = f / FPS - l.at, w = l.words.find((x) => t >= x[1] - 0.04 && t <= x[2] + 0.04), s = (w?.[0] ?? "a").toLowerCase().replace(/[^a-z]/g, "") || "a";
  const c = w ? s[Math.min(s.length - 1, Math.floor(((t - w[1]) / Math.max(0.05, w[2] - w[1])) * s.length))] ?? "a" : "a";
  const shape = "ouw".includes(c) ? "o" : "eis".includes(c) ? "e" : "mbp".includes(c) ? "m" : "a";
  return { open: shape === "m" ? 0 : l.env[f - T(l.id)] ?? 0, shape };
};
export const C = { cream: "#fffaf0", navy: "#22304a", red: "#d94f3d", gold: "#f2c14e", teal: "#2f7f86", grey: "#aab7c4", green: "#7a9e87" };
export const font = (s: number, w = 800) => ({ font: `${w} ${s}px 'Avenir Next', 'Segoe UI', Arial, sans-serif` });
export const hand = (s: number) => ({ font: `400 ${s}px 'Marker Felt', 'Comic Sans MS', cursive` });
export const wrap = (x: number, w: number) => ((x % w) + w) % w;
export const hills = (y: number, amp: number, k: number, off: number) => {
  let d = `M -400 ${H + 400}`; for (let x = -400; x <= W + 400; x += 60) d += ` L ${x} ${(y + Math.sin((x + off) / k) * amp + Math.sin((x + off) / (k * 0.37)) * amp * 0.35).toFixed(1)}`; return d + ` L ${W + 400} ${H + 400} Z`; };
export const shake = (f: number, a: number) => `translate(${(rnd(f) - 0.5) * a * 2} ${(rnd(f + 99) - 0.5) * a * 2})`;

export const Cloud: React.FC<{ x: number; y: number; s: number; c?: string }> = ({ x, y, s, c = C.cream }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} filter="url(#paper)"><path fill={c} d="M-170 50 C-230 50 -230 -20 -165 -20 C-160 -80 -70 -95 -45 -45 C-20 -105 85 -95 85 -30 C150 -45 190 45 120 50 Z" /></g>);
/** a paper sign that pops in at frame `from` */
export const Sign: React.FC<{ f: number; from: number; x: number; y: number; text: string; size?: number; bg?: string; fg?: string; rot?: number; to?: number }> = ({ f, from, x, y, text, size = 50, bg = C.navy, fg = C.cream, rot = -3, to = 1e9 }) => {
  if (f < from || f >= to) return null;
  const w = text.length * size * 0.66 + 60, k = pop(f, from);
  return <g transform={`translate(${x} ${y}) rotate(${rot + (1 - k) * 14}) scale(${k})`} filter="url(#paper)"><rect x={-w / 2} y={-size * 0.95} width={w} height={size * 1.9} rx={8} fill={bg} /><text textAnchor="middle" y={size * 0.35} fill={fg} style={font(size)}>{text}</text></g>;
};
/** side view of the jet, nose right. gear 0..1, tyres blown, engine puffs while `run` is true */
export const JetSide: React.FC<{ f: number; run?: boolean; gear?: number; noseGear?: number; flat?: boolean; spin?: number; faces?: boolean }> = ({ f, run = true, gear = 0, noseGear = gear, flat, spin = 0, faces }) => {
  const wheel = (x: number, k: number, blown?: boolean) => k > 0.02 && <g transform={`translate(${x} ${40 + 58 * k})`}><rect x={-6} y={-40} width={12} height={46} fill="#7d8896" />{[-20, 20].map((dx) => <g key={dx} transform={`translate(${dx} 20) scale(1 ${blown ? 0.72 : 1}) rotate(${spin})`}><circle r={21} fill="#1c1f2a" /><circle r={8} fill="#aab7c4" /><rect x={-2} y={-20} width={4} height={12} fill="#555d6b" /></g>)}</g>;
  return <g>
    {run && Array.from({ length: 5 }, (_, i) => { const t = ((f + i * 9) % 36) / 36; return <circle key={i} cx={-20 - t * 330} cy={80 - t * 24 + rnd(i) * 14} r={12 + t * 34} fill={C.cream} opacity={1 - t} filter="url(#paperFlat)" />; })}
    <g filter="url(#paperFlat)">{wheel(-70, gear, flat)}{wheel(290, noseGear)}</g>
    <g filter="url(#paper)"><path d={JET.tail} fill="#a8382b" /></g><g filter="url(#paper)"><path d={JET.fin} fill={C.red} /></g>
    <g filter="url(#paper)"><path d={JET.body} fill={C.cream} /><path d={JET.belly} fill="#c9d3dc" /><path d="M -400 -4 L 404 -4 L 400 10 L -410 10 Z" fill={C.red} />
      {JET.windows.map((x, i) => <g key={x}><rect x={x} y={-32} width={12} height={17} rx={5} fill={run ? "#ffd98a" : "#2d4059"} />{faces && i % 2 === 0 && <circle cx={x + 6} cy={-22} r={5} fill="#e9b48f" />}</g>)}<path d={JET.cockpit} fill="#2d4059" /></g>
    <g filter="url(#paper)"><path d={JET.wing} fill={C.grey} /></g>
    <g filter="url(#paper)"><path d={JET.engine} fill="#3b4a63" /><ellipse cx={104} cy={82} rx={9} ry={24} fill="#151a28" /></g>
  </g>;
};
/** from above, nose right: the left wing is at the top of the screen */
export const JetTop: React.FC<{ f: number; left: boolean; right: boolean }> = ({ f, left, right }) => {
  const trail = (y: number, on: boolean) => on && Array.from({ length: 6 }, (_, i) => { const t = ((f + i * 7) % 42) / 42; return <circle key={i} cx={-30 - t * 520} cy={y} r={10 + t * 20} fill={C.cream} opacity={0.9 * (1 - t)} filter="url(#paperFlat)" />; });
  return <g>{trail(-150, left)}{trail(150, right)}
    {[[-150, left], [150, right]].map(([y, on]) => <g key={y as number} transform={`translate(0 ${y})`} filter="url(#paper)"><path d="M -40 -24 L 70 -28 Q 86 0 70 28 L -40 24 Z" fill={on ? "#3b4a63" : "#22252e"} /><rect x={62} y={-22} width={9} height={44} fill={on ? C.gold : "#4a4d57"} /></g>)}
    <g filter="url(#paper)"><path d="M 50 -50 L -120 -410 L -195 -410 L -120 -46 Z M 50 50 L -120 410 L -195 410 L -120 46 Z" fill={C.grey} /></g>
    <g filter="url(#paper)"><path d="M -360 -20 L -440 -165 L -490 -165 L -440 0 L -490 165 L -440 165 L -360 20 Z" fill="#a8382b" /></g>
    <g filter="url(#paper)"><path d="M 430 0 C 430 -48 340 -58 260 -58 L -280 -54 C -380 -44 -440 -16 -450 0 C -440 16 -380 44 -280 54 L 260 58 C 340 58 430 48 430 0 Z" fill={C.cream} /><path d="M 372 -30 Q 396 0 372 30 L 350 24 Q 364 0 350 -24 Z" fill="#2d4059" /></g>
    <g filter="url(#paperFlat)"><path d="M -300 -7 L -470 -9 L -470 9 L -300 7 Z" fill={C.red} /></g></g>;
};
/** from the front, coming at us */
export const JetFront: React.FC<{ roll?: number; gear?: boolean }> = ({ roll = 0, gear }) => <g transform={`rotate(${roll})`}>
  <g filter="url(#paper)"><path d="M -12 -40 L -6 -190 L 6 -190 L 12 -40 Z" fill={C.red} /><path d="M -150 -62 L 150 -62 L 140 -50 L -140 -50 Z" fill="#a8382b" /></g>
  <g filter="url(#paper)"><path d="M -40 30 L -520 -34 L -520 -22 L -40 56 Z M 40 30 L 520 -34 L 520 -22 L 40 56 Z" fill={C.grey} /></g>
  {gear && <g filter="url(#paperFlat)">{[-80, 80].map((x) => <g key={x}><rect x={x - 5} y={40} width={10} height={70} fill="#7d8896" /><rect x={x - 18} y={96} width={14} height={40} rx={6} fill="#1c1f2a" /><rect x={x + 4} y={96} width={14} height={40} rx={6} fill="#1c1f2a" /></g>)}</g>}
  {[-190, 190].map((x) => <g key={x} filter="url(#paper)"><circle cx={x} cy={48} r={40} fill="#3b4a63" /><circle cx={x} cy={48} r={28} fill="#151a28" /></g>)}
  <g filter="url(#paper)"><circle r={74} fill={C.cream} /><path d="M -54 -22 Q 0 -56 54 -22 L 48 -2 Q 0 -24 -48 -2 Z" fill="#2d4059" /></g><rect x={-3} y={-42} width={6} height={30} fill={C.cream} /></g>;
