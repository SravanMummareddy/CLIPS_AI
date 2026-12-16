// Two paper puppets talking: mouths follow the recorded voices, with blinks, looks and camera cuts to whoever speaks.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { H, Mouth, PaperDefs, Say, W, ease, mouthAt, onTwos, rnd, speechEnd } from "./lib";

const A1 = 12, B1 = A1 + speechEnd("talk1") + 7, A2 = B1 + speechEnd("talk2") + 12, B2 = A2 + speechEnd("talk3") + 14;
export const TALK_FRAMES = B2 + speechEnd("talk4") + 34;

const MouthArt: React.FC<{ m: Mouth; sad: number }> = ({ m, sad }) => {
  if (m.open < 0.12) return <path d={`M -30 ${sad * 8} Q 0 ${10 - sad * 20} 30 ${sad * 8}`} fill="none" stroke="#5a1f1f" strokeWidth={8} strokeLinecap="round" />;
  const h = 12 + m.open * (m.shape === "e" ? 20 : 38), w = m.shape === "o" ? 21 : m.shape === "e" ? 40 : 32;
  return <g><ellipse cy={4} rx={w} ry={h / 2 + 3} fill="#5a1f1f" />{m.shape !== "o" && <rect x={-w * 0.66} y={4 - h / 2 - 1} width={w * 1.32} height={Math.min(9, h / 3)} rx={4} fill="#fffaf0" />}{h > 26 && <ellipse cy={4 + h * 0.28} rx={w * 0.55} ry={h * 0.17} fill="#d9665b" />}</g>;
};
const Pilot: React.FC<{ f: number; seed: number; skin: string; hair: string; captain?: boolean; m: Mouth; look: number; shock: number }> = ({ f, seed, skin, hair, captain, m, look, shock }) => {
  const blink = (f + seed * 31) % 74 < 5, nod = m.open * 5, tilt = Math.sin(f / 23 + seed) * 1.6 + look * 2;
  return <g>
    <g filter="url(#paper)"><path d="M -235 480 C -235 265 -130 205 -55 188 L 55 188 C 130 205 235 265 235 480 Z" fill="#f4f1ea" /></g>
    <g filter="url(#paperFlat)"><path d="M -52 186 L 0 240 L 52 186 L 66 214 L 14 272 L 0 250 L -14 272 L -66 214 Z" fill="#fffdf7" /><path d="M -17 246 L 17 246 L 26 420 L 0 452 L -26 420 Z" fill="#22304a" /></g>
    {[-1, 1].map((s) => <g key={s} transform={`translate(${s * 158} 262) rotate(${s * 24})`} filter="url(#paperFlat)"><rect x={-50} y={-19} width={100} height={38} rx={6} fill="#22304a" />{[0, 1, 2, ...(captain ? [3] : [])].map((i) => <rect key={i} x={-40 + i * 20} y={-19} width={9} height={38} fill="#f2c14e" />)}</g>)}
    <g transform={`translate(0 ${-nod}) rotate(${tilt} 0 190)`}>
      <g filter="url(#paperFlat)"><rect x={-44} y={110} width={88} height={100} rx={20} fill={skin} /><rect x={-44} y={148} width={88} height={20} fill="#000" opacity={0.1} /></g>
      {[-1, 1].map((s) => <g key={s} filter="url(#paperFlat)"><ellipse cx={s * 124} cy={14} rx={24} ry={34} fill={skin} /></g>)}
      <g filter="url(#paper)"><path d="M -122 -70 C -122 -165 122 -165 122 -70 L 116 62 C 108 168 -108 168 -116 62 Z" fill={skin} /></g>
      {captain ? <g filter="url(#paperFlat)"><path d="M -124 -50 L -124 12 L -100 -2 L -98 -60 Z M 124 -50 L 124 12 L 100 -2 L 98 -60 Z" fill={hair} /></g>
        : <g filter="url(#paperFlat)"><path d="M -128 -22 C -150 -190 -40 -205 10 -186 C 120 -200 148 -110 128 -22 L 106 -72 C 60 -98 10 -74 -30 -100 C -60 -70 -90 -80 -106 -62 Z" fill={hair} /></g>}
      {[-1, 1].map((s) => <g key={s} transform={`translate(${s * 48} -8)`}><ellipse rx={27} ry={blink ? 3 : 29 + shock * 9} fill={blink ? "#5b3a2e" : "#fffdf7"} />{!blink && <circle cx={look * 11} cy={2} r={12 - shock * 3} fill="#1c1a26" />}
        <g transform={`translate(0 ${captain ? -39 - shock * 3 : -50 - shock * 20 - m.open * 4}) rotate(${s * (shock * -10 + 4)})`} filter="url(#paperFlat)"><rect x={-31} y={-7} width={62} height={15} rx={7} fill={hair} /></g></g>)}
      <g filter="url(#paperFlat)"><path d="M -8 -2 C -30 40 -32 56 0 58 C 34 56 28 34 10 -2 Z" fill={skin} /><path d="M -22 52 C -8 62 14 62 24 48 C 20 58 -14 62 -22 52 Z" fill="#000" opacity={0.18} /></g>
      <g transform="translate(0 98)"><MouthArt m={m} sad={shock} /></g>
      {captain && <g filter="url(#paperFlat)"><path d="M 0 66 C -26 58 -62 66 -74 90 C -46 92 -18 90 0 80 C 18 90 46 92 74 90 C 62 66 26 58 0 66 Z" fill={hair} /></g>}
      {captain ? <g><g filter="url(#paper)"><path d="M -150 -112 C -190 -190 -120 -232 0 -232 C 120 -232 190 -190 150 -112 Z" fill="#2b3b5b" /></g><g filter="url(#paperFlat)"><path d="M -138 -128 L 138 -128 L 134 -88 L -134 -88 Z" fill="#16203a" /><path d="M -132 -92 C -80 -56 80 -56 132 -92 L 120 -70 C 70 -34 -70 -34 -120 -70 Z" fill="#0e1526" /><path d="M -60 -168 L -16 -156 L 0 -182 L 16 -156 L 60 -168 L 20 -136 L -20 -136 Z" fill="#f2c14e" /></g></g>
        : <g filter="url(#paperFlat)"><path d="M -136 0 C -150 -236 150 -236 136 0" fill="none" stroke="#1c2233" strokeWidth={17} /><rect x={-156} y={-32} width={40} height={84} rx={17} fill="#1c2233" /><rect x={116} y={-32} width={40} height={84} rx={17} fill="#1c2233" /><path d="M -136 44 C -138 118 -108 140 -66 134" fill="none" stroke="#1c2233" strokeWidth={9} /><circle cx={-62} cy={133} r={12} fill="#1c2233" /></g>}
    </g>
  </g>;
};

export const Talk: React.FC = () => {
  const real = useCurrentFrame(), f = onTwos(real);
  const pick = (ids: ["talk1" | "talk3", number][] | ["talk2" | "talk4", number][]): Mouth => { for (const [id, at] of ids) { const m = mouthAt(id, at, real); if (m.open > 0) return m; } return { open: 0, shape: "m" }; };
  const mA = pick([["talk1", A1], ["talk3", A2]]), mB = pick([["talk2", B1], ["talk4", B2]]);
  // camera: slow push on both, cut to co-pilot, cut to captain, whip pan to co-pilot, drop back to both
  const END = B2 + speechEnd("talk4") + 6;
  const cam = real < B1 ? { x: 960 - ease(real, 0, B1, 0, 70), y: 540, z: 1 + ease(real, 0, B1, 0, 0.14) }
    : real < A2 - 5 ? { x: 1330, y: 500, z: 1.55 + ease(real, B1, A2, 0, 0.1) }
    : real < END ? { x: 590 + ease(real, B2 - 11, B2 - 3, 0, 740), y: 500, z: 1.8 + ease(real, B2, END, 0, 0.16) }
    : { x: 960, y: 540, z: 1.04 + ease(real, END, END + 40, 0, 0.05) };
  const shockA = ease(real, B2 + 10, B2 + 16), shockB = ease(real, A2 + 6, A2 + 14);
  const cloud = (x: number, y: number, s: number) => <path transform={`translate(${((x - f * 4) % 620 + 620) % 620 - 100} ${y}) scale(${s})`} d="M-170 50 C-230 50 -230 -20 -165 -20 C-160 -80 -70 -95 -45 -45 C-20 -105 85 -95 85 -30 C150 -45 190 45 120 50 Z" fill="#fffaf0" />;
  return (
    <AbsoluteFill style={{ background: "#33415f" }}><svg width={W} height={H}><PaperDefs />
      <defs><clipPath id="wl"><path d="M 20 170 L 330 120 L 330 560 L 20 600 Z" /></clipPath><clipPath id="wr"><path d="M 1590 120 L 1900 170 L 1900 600 L 1590 560 Z" /></clipPath></defs>
      <g transform={`translate(960 540) scale(${cam.z}) translate(${-cam.x} ${-cam.y})`}>
        <rect x={-200} y={-200} width={W + 400} height={H + 400} fill="#4a5c80" filter="url(#paperBig)" />
        <g filter="url(#paper)"><rect x={800} y={150} width={320} height={800} rx={18} fill="#647aa3" /></g><g filter="url(#paperFlat)"><rect x={885} y={215} width={150} height={120} rx={14} fill="#f6d58a" /><circle cx={1075} cy={560} r={15} fill="#f2c14e" /></g>
        {[["wl", "M 20 170 L 330 120 L 330 560 L 20 600 Z", 0], ["wr", "M 1590 120 L 1900 170 L 1900 600 L 1590 560 Z", 1570]].map(([id, dd, x]) => <g key={id as string}><g filter="url(#paper)"><path d={dd as string} fill="#8fd0e6" stroke="#22304a" strokeWidth={26} strokeLinejoin="round" /></g><g clipPath={`url(#${id})`}><g transform={`translate(${x} 0)`}>{cloud(200, 280, 0.55)}{cloud(480, 440, 0.7)}</g></g></g>)}
        <g filter="url(#paperBig)"><path d="M -200 -200 H 2120 V 70 C 1500 20 420 20 -200 70 Z" fill="#33415f" /></g>
        {Array.from({ length: 30 }, (_, i) => <g key={i} filter="url(#paperFlat)"><rect x={560 + (i % 10) * 82} y={-40 + Math.floor(i / 10) * 30} width={26} height={17} rx={4} fill={["#f2c14e", "#e96a4e", "#8fd3b6", "#dfe6f2"][Math.floor(rnd(i) * 4)]} opacity={0.5 + 0.5 * rnd(i + Math.floor(f / 20))} /></g>)}
        {[590, 1330].map((x) => <g key={x} filter="url(#paper)"><path d={`M ${x - 215} 1200 L ${x - 190} 420 C ${x - 180} 330 ${x + 180} 330 ${x + 190} 420 L ${x + 215} 1200 Z`} fill="#8a5a3c" /></g>)}
        <g transform="translate(590 500)"><Pilot f={f} seed={1} captain skin="#e9b48f" hair="#8d8f98" m={mA} look={real < 5 ? 0 : 1} shock={shockA} /></g>
        <g transform="translate(1330 500)"><Pilot f={f} seed={2} skin="#c98b62" hair="#33231d" m={mB} look={shockB > 0.5 ? 0.15 : -1} shock={shockB} /></g>
        <g filter="url(#paperBig)"><path d="M -200 1400 V 930 C 300 850 1620 850 2120 930 V 1400 Z" fill="#22304a" /></g>
        {[300, 520, 960, 1400, 1620].map((x, i) => <g key={x} transform={`translate(${x} ${980})`} filter="url(#paperFlat)"><circle r={50} fill="#f4ead2" /><path d={`M 0 0 L ${Math.sin(-2 + f / 60 + i) * 34} ${-Math.cos(-2 + f / 60 + i) * 34}`} stroke="#d94f3d" strokeWidth={7} strokeLinecap="round" /><circle r={7} fill="#22304a" /></g>)}
      </g></svg>
      <Say id="talk1" at={A1} /><Say id="talk2" at={B1} /><Say id="talk3" at={A2} /><Say id="talk4" at={B2} />
    </AbsoluteFill>
  );
};
