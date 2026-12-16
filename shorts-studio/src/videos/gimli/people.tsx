// Paper people: Bust (close-up puppet with arms and emotions) and Mini (full body, for crowds).
import React from "react";
import type { Mouth } from "../styles/lib";
import { C, rnd } from "./kit";

export type Mood = { worry?: number; joy?: number; brow?: number; lookX?: number; lookY?: number; sweat?: number };
const MouthArt: React.FC<{ m: Mouth; worry: number; joy: number }> = ({ m, worry, joy }) => {
  const c = joy - worry;
  if (m.open < 0.12) return <path d={`M -34 ${-c * 9} Q 0 ${c * 24 + 4} 34 ${-c * 9}`} fill="none" stroke="#5a1f1f" strokeWidth={8} strokeLinecap="round" />;
  const h = 12 + m.open * (m.shape === "e" ? 24 : 46), w = (m.shape === "o" ? 22 : m.shape === "e" ? 42 : 34) + joy * 6;
  return <g><path d={`M ${-w} ${2 - joy * 6} Q 0 ${-h * 0.55 + joy * 8} ${w} ${2 - joy * 6} Q ${w * 0.9} ${h} 0 ${h} Q ${-w * 0.9} ${h} ${-w} ${2 - joy * 6} Z`} fill="#5a1f1f" />{m.shape !== "o" && <path d={`M ${-w * 0.7} ${1 - joy * 3} Q 0 ${-h * 0.36 + joy * 6} ${w * 0.7} ${1 - joy * 3} L ${w * 0.62} 9 Q 0 ${2 + joy * 6} ${-w * 0.62} 9 Z`} fill={C.cream} />}{h > 26 && <ellipse cy={h * 0.72} rx={w * 0.5} ry={h * 0.2} fill="#d9665b" />}</g>;
};
/** one arm: shoulder -> elbow -> hand, in puppet coordinates */
export const Arm: React.FC<{ side: 1 | -1; hx: number; hy: number; sleeve: string; skin: string; children?: React.ReactNode }> = ({ side, hx, hy, sleeve, skin, children }) => {
  const sx = side * 185, sy = 300, ex = (sx + hx) / 2 + side * 95, ey = (sy + hy) / 2 + 70;
  return <g><g filter="url(#paper)"><path d={`M ${sx} ${sy} Q ${ex} ${ey} ${hx} ${hy}`} fill="none" stroke={sleeve} strokeWidth={62} strokeLinecap="round" /></g>{children}<g filter="url(#paperFlat)"><circle cx={hx} cy={hy} r={38} fill={skin} />{[-1, 0, 1].map((i) => <rect key={i} x={hx + i * 19 - 9} y={hy - 58} width={18} height={46} rx={9} fill={skin} />)}</g></g>;
};
export type Kind = "cap" | "cop" | "crew";
const LOOK: Record<Kind, { skin: string; hair: string; shirt: string }> = { cap: { skin: "#e9b48f", hair: "#8d8f98", shirt: "#f4f1ea" }, cop: { skin: "#c98b62", hair: "#33231d", shirt: "#f4f1ea" }, crew: { skin: "#f0c29c", hair: "#b5562b", shirt: "#e98a2e" } };
export const skinOf = (k: Kind) => LOOK[k].skin;
export const Bust: React.FC<{ f: number; kind: Kind; m: Mouth; mood?: Mood; lean?: number }> = ({ f, kind, m, mood = {}, lean = 0 }) => {
  const { skin, hair, shirt } = LOOK[kind], { worry = 0, joy = 0, brow = 0, lookX = 0, lookY = 0, sweat = 0 } = mood;
  const seed = kind.length * 7 + kind.charCodeAt(1), blink = (f + seed * 31) % 82 < 5 && worry < 0.8, nod = m.open * 7, tilt = Math.sin(f / 23 + seed) * 1.8 + lookX * 3 + lean, wide = Math.max(worry, brow);
  const pilot = kind !== "crew";
  return <g>
    <g filter="url(#paper)"><path d="M -235 640 C -235 265 -130 205 -55 188 L 55 188 C 130 205 235 265 235 640 Z" fill={shirt} />{!pilot && <path d="M -150 222 L -100 206 L -84 640 L -150 640 Z M 150 222 L 100 206 L 84 640 L 150 640 Z M -226 400 L 226 400 L 228 440 L -228 440 Z" fill="#f7ec9a" />}</g>
    {pilot && <g filter="url(#paperFlat)"><path d="M -52 186 L 0 240 L 52 186 L 66 214 L 14 272 L 0 250 L -14 272 L -66 214 Z" fill="#fffdf7" /><path d="M -17 246 L 17 246 L 26 420 L 0 452 L -26 420 Z" fill={C.navy} /></g>}
    {pilot && [-1, 1].map((s) => <g key={s} transform={`translate(${s * 158} 262) rotate(${s * 24})`} filter="url(#paperFlat)"><rect x={-50} y={-19} width={100} height={38} rx={6} fill={C.navy} />{[0, 1, 2, ...(kind === "cap" ? [3] : [])].map((i) => <rect key={i} x={-40 + i * 20} y={-19} width={9} height={38} fill={C.gold} />)}</g>)}
    <g transform={`translate(0 ${-nod}) rotate(${tilt} 0 190)`}>
      <g filter="url(#paperFlat)"><rect x={-44} y={110} width={88} height={100} rx={20} fill={skin} /><rect x={-44} y={148} width={88} height={20} fill="#000" opacity={0.1} /></g>
      {[-1, 1].map((s) => <g key={s} filter="url(#paperFlat)"><ellipse cx={s * 124} cy={14} rx={24} ry={34} fill={skin} /></g>)}
      <g filter="url(#paper)"><path d={`M -122 -70 C -122 -165 122 -165 122 -70 L 116 62 C 108 ${168 + m.open * 12} -108 ${168 + m.open * 12} -116 62 Z`} fill={skin} /></g>
      {kind === "cop" ? <g filter="url(#paperFlat)"><path d="M -128 -22 C -150 -190 -40 -205 10 -186 C 120 -200 148 -110 128 -22 L 106 -72 C 60 -98 10 -74 -30 -100 C -60 -70 -90 -80 -106 -62 Z" fill={hair} /></g> : <g filter="url(#paperFlat)"><path d="M -124 -50 L -124 12 L -100 -2 L -98 -60 Z M 124 -50 L 124 12 L 100 -2 L 98 -60 Z" fill={hair} /></g>}
      {joy > 0.4 && [-1, 1].map((s) => <circle key={s} cx={s * 78} cy={58} r={22} fill="#e8705e" opacity={0.28} />)}
      {[-1, 1].map((s) => <g key={s} transform={`translate(${s * 48} -8)`}><ellipse rx={27 + wide * 3} ry={blink ? 3 : 28 + wide * 10 - joy * 5} fill={blink ? "#5b3a2e" : "#fffdf7"} />{!blink && <g><circle cx={lookX * 12} cy={2 + lookY * 12} r={13 - worry * 4} fill="#1c1a26" /><circle cx={lookX * 12 + 4} cy={-2 + lookY * 12} r={3.5} fill="#fff" /></g>}
        <g transform={`translate(0 ${(kind === "cop" ? -50 : -42) - (kind === "cop" ? 20 : 4) * wide - m.open * 4}) rotate(${s * (worry * 16 - joy * 5 + 2)})`} filter="url(#paperFlat)"><rect x={-31} y={-7} width={62} height={15} rx={7} fill={hair} /></g></g>)}
      <g filter="url(#paperFlat)"><path d="M -8 -2 C -30 40 -32 56 0 58 C 34 56 28 34 10 -2 Z" fill={skin} /><path d="M -22 52 C -8 62 14 62 24 48 C 20 58 -14 62 -22 52 Z" fill="#000" opacity={0.18} /></g>
      <g transform="translate(0 96)"><MouthArt m={m} worry={worry} joy={joy} /></g>
      {kind === "cap" && <g filter="url(#paperFlat)"><path d="M 0 64 C -26 56 -62 64 -74 88 C -46 90 -18 88 0 78 C 18 88 46 90 74 88 C 62 64 26 56 0 64 Z" fill={hair} /></g>}
      {sweat > 0 && [0, 1, 2].map((i) => { const t = ((f + i * 13) % 40) / 40; return <path key={i} transform={`translate(${[-104, 108, 92][i]} ${-70 + t * 90}) scale(${sweat})`} opacity={1 - t * t} d="M 0 -18 C 10 -2 12 4 0 14 C -12 4 -10 -2 0 -18 Z" fill="#7cc7e8" />; })}
      {kind === "cap" && <g><g filter="url(#paper)"><path d="M -150 -112 C -190 -190 -120 -232 0 -232 C 120 -232 190 -190 150 -112 Z" fill="#2b3b5b" /></g><g filter="url(#paperFlat)"><path d="M -138 -128 L 138 -128 L 134 -88 L -134 -88 Z" fill="#16203a" /><path d="M -132 -92 C -80 -56 80 -56 132 -92 L 120 -70 C 70 -34 -70 -34 -120 -70 Z" fill="#0e1526" /><path d="M -60 -168 L -16 -156 L 0 -182 L 16 -156 L 60 -168 L 20 -136 L -20 -136 Z" fill={C.gold} /></g></g>}
      {kind === "cop" && <g filter="url(#paperFlat)"><path d="M -136 0 C -150 -236 150 -236 136 0" fill="none" stroke="#1c2233" strokeWidth={17} /><rect x={-156} y={-32} width={40} height={84} rx={17} fill="#1c2233" /><rect x={116} y={-32} width={40} height={84} rx={17} fill="#1c2233" /><path d="M -136 44 C -138 118 -108 140 -66 134" fill="none" stroke="#1c2233" strokeWidth={9} /><circle cx={-62} cy={133} r={12} fill="#1c2233" /></g>}
      {kind === "crew" && <g filter="url(#paper)"><path d="M -134 -72 C -140 -210 140 -210 134 -72 Z" fill={C.teal} /><path d="M -60 -86 C 0 -108 130 -104 196 -70 C 150 -50 20 -56 -60 -66 Z" fill="#246269" /></g>}
    </g></g>;
};
/** a small full-body person, feet at y = 0, about 200 tall. arms: raise 0..1 */
export const Mini: React.FC<{ i: number; x: number; y: number; s?: number; raise?: number; run?: number; shirt?: string; hop?: number; m?: Mouth; children?: React.ReactNode }> = ({ i, x, y, s = 1, raise = 0, run, shirt, hop = 0, m, children }) => {
  const skin = ["#e9b48f", "#c98b62", "#8a5a3c", "#f0c29c"][Math.floor(rnd(i) * 4)], top = shirt ?? ["#d94f3d", "#2f7f86", "#f2c14e", "#7a5ea8", "#3d7563", "#e98a2e"][Math.floor(rnd(i + 5) * 6)], hair = ["#33231d", "#8a5a2e", "#1c1a26", "#b5562b"][Math.floor(rnd(i + 9) * 4)];
  const st = run === undefined ? 8 : Math.sin(run) * 34, a = 24 + raise * 130;
  return <g transform={`translate(${x} ${y - hop}) scale(${s})`} filter="url(#paperFlat)">
    {[1, -1].map((k) => <path key={k} d={`M 0 -82 L ${k * st} -4`} stroke="#2d4059" strokeWidth={20} strokeLinecap="round" />)}
    {[1, -1].map((k) => <g key={k} transform={`translate(${k * 24} -138) rotate(${run === undefined ? -k * a : Math.sin(run + k) * 50 * k})`}><path d="M 0 0 L 0 58" stroke={top} strokeWidth={16} strokeLinecap="round" /><circle cy={64} r={10} fill={skin} /></g>)}
    <path d="M -28 -76 L -30 -138 Q 0 -156 30 -138 L 28 -76 Z" fill={top} /><circle cy={-178} r={31} fill={skin} /><path d="M -32 -178 C -34 -222 34 -222 32 -178 C 20 -198 -20 -198 -32 -178 Z" fill={hair} />
    <circle cx={-10} cy={-178} r={4} fill="#1c1a26" /><circle cx={12} cy={-178} r={4} fill="#1c1a26" />{m && m.open > 0.1 || raise > 0.5 ? <ellipse cx={1} cy={-162} rx={7} ry={3 + (m ? m.open * 8 : 5)} fill="#5a1f1f" /> : <path d="M -8 -164 Q 1 -158 10 -164" stroke="#5a1f1f" strokeWidth={3} fill="none" />}{children}</g>;
};
