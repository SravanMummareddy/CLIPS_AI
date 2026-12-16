// Act 1: hook, route map, the fuel check and the mistake. Every scene gets the global frame f.
import React from "react";
import { JET } from "../styles/lib";
import { CANADA, LAKES, USA, P, along, arc, d, xy } from "../styles/FlightMap";
import { C, Cloud, E, H, JetSide, Sign, T, W, at, ease, font, hand, hills, mouthOf, pop, rnd, shake, wrap } from "./kit";
import { Arm, Bust, Mini, Mood, skinOf } from "./people";

type S = { f: number };
export const Sky: React.FC<{ f: number; cols: string[]; sun?: [number, number, string] }> = ({ f, cols, sun }) => <g>
  <rect x={-400} y={-400} width={W + 800} height={H + 800} fill={cols[0]} filter="url(#paperBig)" />{cols.slice(1).map((c, i) => <path key={i} filter="url(#paperBig)" fill={c} d={hills(230 + i * 165, 26, 300, i * 400 + f)} />)}
  {sun && <g filter="url(#paper)"><circle cx={sun[0]} cy={sun[1]} r={115} fill={sun[2]} /></g>}</g>;
const DUSK = ["#e88b6a", "#f2a77e", "#f7c59b", "#fbe0ba"];

export const Hook: React.FC<S> = ({ f }) => {
  const end = E("hook2"), z = 1.5 - ease(f, 0, 70, 0, 0.45) + ease(f, 70, end + 10, 0, 0.16), warn = at("hook2", "out"), need = ease(f, T("hook2") + 10, warn + 12, 62, -62);
  return <g transform={`translate(960 540) scale(${z}) translate(-960 -540)`}>
    <Sky f={f} cols={DUSK} sun={[1540, 300, "#f26b4e"]} />
    <Cloud x={wrap(1700 - f * 2, 2600) - 300} y={250} s={0.7} c="#fff3df" /><Cloud x={wrap(500 - f * 2.4, 2600) - 300} y={430} s={0.9} c="#fff3df" />
    <path filter="url(#paperBig)" fill="#c98a6b" d={hills(900, 30, 330, f * 2)} /><path filter="url(#paperBig)" fill="#a7644f" d={hills(985, 24, 250, f * 4)} />
    <g transform={`translate(${900 + ease(f, 0, 60, -260, 0)} ${520 + Math.sin(f / 13) * 10}) rotate(${-2 + Math.sin(f / 21)}) scale(1.1)`}><JetSide f={f} /></g>
    <Cloud x={wrap(2300 - f * 16, 3400) - 600} y={800} s={1.5} />
    <Sign f={f} from={T("hook1") + 4} to={T("hook2") - 2} x={560} y={250} text="41,000 FEET" size={58} /><Sign f={f} from={at("hook1", "people") - 16} to={T("hook2") - 2} x={1290} y={775} text="69 PEOPLE" size={52} bg={C.teal} rot={3} />
    {f >= T("hook2") + 4 && <g transform={`translate(1340 290) scale(${pop(f, T("hook2") + 4) * 1.15}) ${f > warn ? shake(f, 4) : ""}`}><g filter="url(#paper)"><circle r={150} fill={C.cream} /><circle r={128} fill={C.navy} /></g>
      <path d="M -92 46 A 103 103 0 0 1 -80 -65" stroke={C.red} strokeWidth={15} fill="none" /><text x={-76} y={44} fill={C.red} style={font(46)}>E</text><text x={48} y={44} fill={C.cream} style={font(46)}>F</text><text textAnchor="middle" y={96} fill={C.gold} style={font(30)}>FUEL</text>
      <path d="M -9 0 L 0 -100 L 9 0 Z" fill={C.gold} transform={`rotate(${need})`} /><circle r={16} fill={C.gold} /></g>}
  </g>;
};

/** the cockpit, used for every pilot conversation */
export const Cockpit: React.FC<{ f: number; cam: { x: number; y: number; z: number }; cap?: Mood; cop?: Mood; dark?: number; alarm?: boolean; tilt?: number; outside?: "sky" | "dusk" | "ground"; children?: React.ReactNode; capArm?: React.ReactNode; copArm?: React.ReactNode; jitter?: number }> = ({ f, cam, cap, cop, dark = 0, alarm, tilt = 0, outside = "dusk", children, capArm, copArm, jitter = 0 }) => {
  const two = Math.floor(f / 2) * 2, blinkOn = alarm && Math.floor(f / 7) % 2 === 0, win = { sky: "#8fd0e6", dusk: "#f7c59b", ground: "#9bbf8d" }[outside];
  return <g><defs><clipPath id="wl"><path d="M 20 170 L 330 120 L 330 560 L 20 600 Z" /></clipPath><clipPath id="wr"><path d="M 1590 120 L 1900 170 L 1900 600 L 1590 560 Z" /></clipPath></defs>
    <g transform={`translate(960 540) rotate(${tilt}) scale(${cam.z}) translate(${-cam.x} ${-cam.y}) ${jitter ? shake(f, jitter) : ""}`}>
      <rect x={-500} y={-500} width={W + 1000} height={H + 1000} fill="#4a5c80" filter="url(#paperBig)" />
      <g filter="url(#paper)"><rect x={800} y={150} width={320} height={800} rx={18} fill="#647aa3" /></g><g filter="url(#paperFlat)"><rect x={885} y={215} width={150} height={120} rx={14} fill={dark > 0.5 ? "#3a4763" : "#f6d58a"} /><circle cx={1075} cy={560} r={15} fill={C.gold} /></g>
      {[["wl", "M 20 170 L 330 120 L 330 560 L 20 600 Z", 0], ["wr", "M 1590 120 L 1900 170 L 1900 600 L 1590 560 Z", 1570]].map(([id, dd, x]) => <g key={id as string}><g filter="url(#paper)"><path d={dd as string} fill={win} stroke={C.navy} strokeWidth={26} strokeLinejoin="round" /></g><g clipPath={`url(#${id})`}><g transform={`translate(${x} 0)`}>
        {outside === "ground" ? [0, 1, 2, 3].map((i) => <path key={i} transform={`translate(${wrap(i * 130 - two * 9, 520) - 80} ${300 + (i % 2) * 130})`} d="M0 60 L34 -40 L68 60 Z" fill="#2f5d50" />) : [[200, 280, 0.55], [480, 440, 0.7]].map(([cx, cy, cs]) => <path key={cx} transform={`translate(${wrap(cx - two * 4, 620) - 100} ${cy}) scale(${cs})`} d="M-170 50 C-230 50 -230 -20 -165 -20 C-160 -80 -70 -95 -45 -45 C-20 -105 85 -95 85 -30 C150 -45 190 45 120 50 Z" fill={C.cream} />)}</g></g></g>)}
      <g filter="url(#paperBig)"><path d="M -500 -500 H 2420 V 70 C 1500 20 420 20 -500 90 Z" fill="#33415f" /></g>
      {Array.from({ length: 30 }, (_, i) => <rect key={i} x={560 + (i % 10) * 82} y={-40 + Math.floor(i / 10) * 30} width={26} height={17} rx={4} fill={dark > 0.5 ? "#1c2538" : ["#f2c14e", "#e96a4e", "#8fd3b6", "#dfe6f2"][Math.floor(rnd(i) * 4)]} opacity={0.5 + 0.5 * rnd(i + Math.floor(f / 20))} />)}
      {[590, 1330].map((x) => <g key={x} filter="url(#paper)"><path d={`M ${x - 215} 1400 L ${x - 190} 420 C ${x - 180} 330 ${x + 180} 330 ${x + 190} 420 L ${x + 215} 1400 Z`} fill="#8a5a3c" /></g>)}
      <g transform="translate(590 500)"><Bust f={two} kind="cap" m={mouthOf("cap", f)} mood={cap} />{capArm}</g><g transform="translate(1330 500)"><Bust f={two} kind="cop" m={mouthOf("cop", f)} mood={cop} />{copArm}</g>
      <g filter="url(#paperBig)"><path d="M -500 1600 V 990 C 300 900 1620 900 2420 990 V 1600 Z" fill={C.navy} /></g>
      <g transform="translate(960 925)"><g filter="url(#paperFlat)"><circle r={42} fill={blinkOn ? "#ff5a3c" : "#7a2f2a"} /></g>{blinkOn && <circle r={130} fill="#ff5a3c" opacity={0.22} />}</g>
      {children}
      <rect x={-500} y={-500} width={W + 1000} height={H + 1000} fill="#0d1230" opacity={dark * 0.42} pointerEvents="none" />{blinkOn && <rect x={-500} y={-500} width={W + 1000} height={H + 1000} fill="#ff3c1c" opacity={0.1} />}
    </g></g>;
};
export const CAM = { both: { x: 960, y: 560, z: 1.05 }, cap: { x: 610, y: 540, z: 1.55 }, cop: { x: 1310, y: 540, z: 1.55 } };
export const push = (c: { x: number; y: number; z: number }, k: number) => ({ ...c, z: c.z * (1 + 0.08 * k) });

export const Alarm: React.FC<S> = ({ f }) => {
  const a = T("hook4") - 3, look = ease(f, T("hook3") - 14, T("hook3") - 6);
  return <Cockpit f={f} alarm={f > T("hook3") - 22} cam={f < a ? push(CAM.both, ease(f, E("hook2"), a) * 2) : push(CAM.cop, ease(f, a, E("hook4")))} cap={{ lookX: look * 0.8, lookY: look * 0.7, brow: look }} cop={{ worry: f < a ? look * 0.4 : 0.9, lookY: look * 0.6, lookX: f < a ? -look : -0.5, brow: 1 }} />;
};

const Tick: React.FC<{ f: number; from: number; x: number; y: number }> = ({ f, from, x, y }) => f < from ? null : <path d={`M ${x} ${y} l 26 28 l 52 -70`} fill="none" stroke={C.teal} strokeWidth={17} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ease(f, from, from + 7)} />;
export const Twice: React.FC<S> = ({ f }) => {
  const a = T("hook5"), w2 = at("hook5", "twice");
  return <g><Sky f={f} cols={["#f4cf8f", "#f7dca8", "#fbe9c6"]} />
    <g transform={`translate(960 ${520 + (1 - pop(f, a - 4)) * 700}) rotate(${-3 + Math.sin(f / 30)}) scale(${1 + ease(f, a, E("hook5"), 0, 0.1)})`}>
      <g filter="url(#paper)"><rect x={-330} y={-400} width={660} height={860} rx={26} fill="#8a5a3c" /></g><g filter="url(#paper)"><rect x={-290} y={-340} width={580} height={770} fill={C.cream} /></g><g filter="url(#paper)"><rect x={-110} y={-430} width={220} height={80} rx={16} fill="#7d8896" /></g>
      <text textAnchor="middle" y={-240} fill={C.navy} style={font(62)}>FUEL CHECK</text>{[0, 1].map((i) => <g key={i}><rect x={-230} y={-160 + i * 150} width={90} height={90} rx={10} fill="none" stroke={C.navy} strokeWidth={9} /><text x={-100} y={-94 + i * 150} fill={C.navy} style={hand(62)}>{["Montreal", "Ottawa"][i]}</text></g>)}
      <Tick f={f} from={at("hook5", "checked")} x={-216} y={-118} /><Tick f={f} from={w2} x={-216} y={32} />
      {f >= w2 && <g transform={`translate(90 240) rotate(-12) scale(${2.2 - 1.2 * ease(f, w2, w2 + 6)})`}><rect x={-190} y={-62} width={380} height={124} rx={12} fill="none" stroke={C.red} strokeWidth={11} /><text textAnchor="middle" y={26} fill={C.red} style={font(74)}>CHECKED</text></g>}
    </g></g>;
};
export const Title: React.FC<S> = ({ f }) => {
  const a = E("hook5") + 8, k = pop(f, a, 16);
  return <g transform={`translate(960 540) scale(${1 + ease(f, a, a + 90, 0, 0.06)}) translate(-960 -540)`}><Sky f={f} cols={["#22304a", "#2d4468", "#3b5c86", "#5d86ad"]} sun={[1480, 270, C.gold]} />
    <Cloud x={380 - f * 0.4} y={300} s={0.9} /><Cloud x={1650 - f * 0.5} y={720} s={1.2} />
    <g transform={`translate(${ease(f, a - 4, a + 80, -300, 2250)} ${ease(f, a, a + 80, 220, 330)}) rotate(5) scale(.5)`}><JetSide f={f} run={false} /></g>
    <g transform={`translate(960 560) rotate(${-2 - (1 - k) * 8}) scale(${k})`}><g filter="url(#paper)"><path d="M -640 -150 L 650 -165 L 630 130 L -655 150 Z" fill={C.red} /></g><text textAnchor="middle" y={48} fill={C.cream} style={{ ...font(150, 900), letterSpacing: 3 }}>GIMLI GLIDER</text></g>
    <g transform={`translate(960 780) rotate(1) scale(${pop(f, a + 14)})`}><g filter="url(#paper)"><rect x={-430} y={-50} width={860} height={100} fill={C.cream} /></g><text textAnchor="middle" y={19} fill={C.navy} style={font(52, 700)}>One tiny mistake. A true story.</text></g></g>;
};

/** paper map; leg 1: Montreal -> Ottawa -> dashed plan to Edmonton. leg 2: Red Lake -> Gimli */
const ROUTE1 = arc(P.mtl, P.ott, 8), PLAN = arc(P.ott, P.edm, 70), FLOWN = [...ROUTE1, ...arc(P.ott, P.red, 60)], GLIDE = arc(P.red, P.gim, 24), WPG: [number, number] = [-97.24, 49.9];
export const FlightMapScene: React.FC<{ f: number; leg: 1 | 2 }> = ({ f, leg }) => {
  const a = leg === 1 ? T("map1") : T("gim1"), tO = leg === 1 ? at("map1", "ottawa") : 0, tE = leg === 1 ? at("map1", "edmonton") : 0, tG = leg === 2 ? at("gim1", "gimli") : 0, tW = leg === 2 ? at("gim1", "winnipeg") : 0, m0 = leg === 1 ? at("map1", "montreal") : 0;
  const near = [(xy(P.red)[0] + xy(P.gim)[0]) / 2, (xy(P.gim)[1] + xy(WPG)[1]) / 2 - 8], east = [(xy(P.mtl)[0] + xy(P.ott)[0]) / 2 - 60, xy(P.ott)[1]];
  const k = leg === 1 ? ease(f, tO - 4, tE + 8) : ease(f, a - 6, a + 34), z = leg === 1 ? 1.75 + ease(f, a - 12, tO, 0, 0.4) * (1 - k) - 0.71 * k : 1.6 + 2.5 * k + 0.004 * Math.max(0, f - a - 34);
  const cx = leg === 1 ? east[0] + (W / 2 - east[0]) * k : near[0], cy = leg === 1 ? east[1] + (H / 2 - east[1]) * k : near[1], s = 1 / Math.sqrt(z);
  const t1 = leg === 1 ? ease(f, m0 + 4, tO + 12) : 1, t2 = leg === 2 ? ease(f, tG, E("gim1") + 20, 0, 0.45) : 0, fly2 = leg === 1 ? ease(f, tE - 4, E("map1") + 50, 0, 0.2) : 0;
  const p = leg === 2 ? along(GLIDE, Math.max(t2, 0.001)) : fly2 > 0 ? along(PLAN, fly2) : along(ROUTE1, t1), ang = p.a;
  const Pin: React.FC<{ at2: [number, number]; name: string; from: number; c?: string; side?: 1 | -1 | 0; drop?: number }> = ({ at2, name, from, c = C.navy, side = 0, drop = 0 }) => { const [x, y] = xy(at2), q = pop(f, from); return f < from ? null : <g transform={`translate(${x} ${y - (1 - q) * 60}) scale(${q * s * 1.1})`}><g filter="url(#paperFlat)"><path d="M0 0 C-8 -18 -20 -26 -20 -40 A20 20 0 1 1 20 -40 C20 -26 8 -18 0 0Z" fill={c} /><circle cy={-40} r={8} fill={C.cream} /></g><text x={side * 34} y={side ? -28 + drop : -78} textAnchor={side === 1 ? "start" : side === -1 ? "end" : "middle"} fill={C.navy} stroke="#fff6e2" strokeWidth={10} paintOrder="stroke" style={font(46)}>{name}</text></g>; };
  return <g transform={`translate(960 540) scale(${z}) translate(${-cx} ${-cy})`}>
    <rect x={-1500} y={-1500} width={W + 3000} height={H + 3000} fill="#6fb1c2" /><g filter="url(#paperBig)"><path d={USA} fill="#e8c98a" /></g><g filter="url(#paperBig)"><path d={CANADA} fill="#f4e3bd" /></g>{LAKES.map((l, i) => <path key={i} d={l} fill="#5fa3b5" stroke="#3f8092" strokeWidth={1.2} />)}
    {leg === 1 && <text x={xy([-104, 57])[0]} y={xy([-104, 57])[1]} textAnchor="middle" fill="#b8925a" opacity={k} style={{ ...font(72), letterSpacing: 26 }}>CANADA</text>}
    <path d={d(PLAN)} fill="none" stroke={C.navy} strokeOpacity={0.45} strokeWidth={6 * s} strokeDasharray={`${14 * s} ${13 * s}`} opacity={leg === 1 ? ease(f, tE - 14, tE) : 1} />
    <path d={d(leg === 1 ? ROUTE1 : FLOWN)} fill="none" stroke={C.red} strokeWidth={11 * s} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - t1} />
    {t2 > 0 && <path d={d(GLIDE)} fill="none" stroke="#f08a24" strokeWidth={11 * s} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - t2} />}
    {leg === 1 && f < m0 && <Sign f={f} from={T("map1") + 8} x={cx - 80} y={cy - 130} size={34} text="JULY 23, 1983" />}
    {leg === 1 ? <g><Pin at2={P.mtl} name="Montreal" from={m0 - 3} /><Pin at2={P.ott} name="Ottawa" from={tO - 3} side={-1} /><Pin at2={P.edm} name="Edmonton" from={tE - 3} /></g> : <g><Pin at2={WPG} name="Winnipeg" from={tW - 4} side={-1} /><Pin at2={P.gim} name={f < tG - 2 ? "?" : "Gimli"} from={at("gim1", "old") - 3} c={C.teal} side={-1} />
      {f > tW + 8 && <g transform={`translate(${xy(WPG)[0]} ${xy(WPG)[1] - 20 * s}) scale(${s * pop(f, tW + 8)})`} stroke={C.red} strokeWidth={16} strokeLinecap="round"><path d="M -44 -44 L 44 44 M 44 -44 L -44 44" /></g>}</g>}
    <g transform={`translate(${p.x} ${p.y}) rotate(${ang}) scale(${0.62 * s})`} filter="url(#paperFlat)"><path d="M92 0 C92 -13 64 -16 44 -16 L14 -16 L-26 -92 L-50 -92 L-28 -15 L-66 -13 L-88 -42 L-104 -42 L-92 0 L-104 42 L-88 42 L-66 13 L-28 15 L-50 92 L-26 92 L14 16 L44 16 C64 16 92 13 92 0Z" fill={C.cream} stroke={C.navy} strokeWidth={5} /></g></g>;
};

/** instrument panel close-up. mode "fuel": three dead fuel gauges. mode "out": screens switch off one by one */
export const Panel: React.FC<{ f: number; mode: "fuel" | "out" }> = ({ f, mode }) => {
  const a = mode === "fuel" ? T("map2") : T("out5"), off = mode === "fuel" ? at("map2", "dead") : at("out5", "black");
  const z = 1 + ease(f, a, a + 110, 0, 0.16);
  return <g transform={`translate(960 500) scale(${z}) translate(-960 -500)`}><rect x={-400} y={-400} width={2720} height={1880} fill={mode === "out" ? "#2c3854" : "#465878"} filter="url(#paperBig)" />
    <g filter="url(#paper)"><rect x={170} y={120} width={1580} height={730} rx={40} fill={mode === "out" ? "#1d2740" : "#2c3b5a"} /></g>
    {mode === "fuel" ? [0, 1, 2].map((i) => { const dead = f > off + i * 3 - 4, fl = !dead && rnd(i * 3 + Math.floor(f / 3)) > 0.45; return <g key={i} transform={`translate(${470 + i * 490} 470)`}><g filter="url(#paper)"><rect x={-200} y={-190} width={400} height={330} rx={26} fill="#151c2e" /></g><rect x={-160} y={-120} width={320} height={160} rx={12} fill={fl ? "#33503f" : "#0b0f1a"} /><text textAnchor="middle" y={-4} fill={fl ? "#8ff0a9" : "#1f2a3d"} style={{ font: "700 96px Menlo, monospace" }}>{fl ? "88.8" : "--.-"}</text><text textAnchor="middle" y={102} fill={C.cream} style={font(38)}>{["LEFT TANK", "CENTER", "RIGHT TANK"][i]}</text></g>; })
      : [0, 1, 2, 3, 4, 5].map((i) => { const x = 440 + (i % 3) * 520, y = 310 + Math.floor(i / 3) * 340, dead = f > a + 10 + i * 5, fl = !dead && f > a && rnd(i + f) > 0.6; return <g key={i} transform={`translate(${x} ${y})`}><g filter="url(#paper)"><rect x={-220} y={-145} width={440} height={290} rx={22} fill="#10162a" /></g><rect x={-190} y={-118} width={380} height={236} rx={10} fill={dead ? "#05070d" : fl ? "#dff3ff" : i % 2 ? "#2f6fa0" : "#37806a"} />{!dead && <g stroke="#eaf6ff" strokeWidth={6} fill="none"><path d={i % 2 ? "M -150 20 L -60 -50 L 40 30 L 150 -40" : "M -160 0 H 160 M 0 -90 V 90"} /><circle r={62} /></g>}{dead && f < a + 18 + i * 5 && <rect x={-190} y={-3} width={380} height={6} fill="#eaf6ff" opacity={1 - ease(f, a + 10 + i * 5, a + 18 + i * 5)} />}</g>; })}
    {mode === "fuel" && <Sign f={f} from={off} x={960} y={770} text="NO READING" size={70} bg={C.red} />}</g>;
};

const Tarmac: React.FC<S> = ({ f }) => <g><Sky f={f * 0.5} cols={["#8fd0e6", "#b5e0ec", "#d8eff2"]} sun={[1560, 190, C.gold]} /><Cloud x={420 - f * 0.3 + 60} y={190} s={0.7} /><g filter="url(#paper)"><path d="M 1180 640 V 470 H 1300 V 380 H 1370 V 470 H 2300 V 640 Z" fill="#c9a27a" /></g>{Array.from({ length: 10 }, (_, i) => <rect key={i} x={1230 + i * 75} y={520} width={42} height={50} fill="#8fb9c9" />)}<g filter="url(#paperBig)"><path d="M -400 1500 V 640 H 2400 V 1500 Z" fill="#8c93a3" /></g></g>;
export const Dipstick: React.FC<S> = ({ f }) => {
  const a = T("stick1"), b = at("stick1", "stick") - 4, m = at("stick1", "then") - 5, up = ease(f, b, b + 10), jab = Math.sin(Math.max(0, f - b - 10) / 3) * 8 * (1 - ease(f, b + 10, b + 40));
  if (f >= m) { const rows = ["7,682 × 1.77 = 13,597", "22,300 − 13,597 = 8,703", "8,703 ÷ 1.77 = 4,917"], n = (f - m) * 2.1; let used = 0;
    return <g><rect width={W} height={H} fill="#b98a5c" filter="url(#paperBig)" /><g transform={`translate(960 470) rotate(-2) scale(${1.05 + ease(f, m, m + 50, 0, 0.06)})`}><g filter="url(#paper)"><rect x={-620} y={-400} width={1240} height={800} fill={C.cream} /></g>{[0, 1, 2, 3, 4, 5].map((i) => <line key={i} x1={-580} x2={580} y1={-230 + i * 110} y2={-230 + i * 110} stroke="#9cc3d6" strokeWidth={4} />)}<line x1={-500} x2={-500} y1={-390} y2={390} stroke="#e7a79f" strokeWidth={5} />
      {rows.map((r, i) => { const s = r.slice(0, Math.max(0, Math.floor(n - used))); used += r.length; return <text key={i} x={-460} y={-135 + i * 165} fill="#2b4a8a" style={hand(98)}>{s}</text>; })}</g></g>; }
  const z = 1 + ease(f, a, m, 0, 0.2);
  return <g transform={`translate(1000 560) scale(${z}) translate(-1000 -560)`}><Tarmac f={f} /><g transform="translate(820 430) scale(1.75)"><JetSide f={f} run={false} gear={1} /></g>
    <g transform={`translate(0 ${-up * 40 + jab})`}><g filter="url(#paperFlat)"><rect x={548} y={640} width={14} height={250} fill={C.gold} />{[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <rect key={i} x={548} y={660 + i * 27} width={14} height={4} fill={C.navy} />)}</g></g><Mini i={3} x={500} y={985} s={1.35} shirt="#e98a2e" raise={up} /><Mini i={7} x={1480} y={960} s={1.2} shirt="#e98a2e" raise={ease(Math.sin(f / 9), -1, 1) * 0.4} />
    <Sign f={f} from={b + 4} to={m} x={900} y={700} text="AN ACTUAL STICK" size={46} /></g>;
};
export const FuelDeal: React.FC<S> = ({ f }) => {
  const a = T("stick2") - 5, q = T("stick3") - 3, ans = T("stick4") - 10, shrug = ease(f, ans + 6, ans + 16), thumbs = pop(f, at("stick2", "good")) * (f < q ? 1 : 0), two = Math.floor(f / 2) * 2;
  const cam = f < q ? { x: 1280, y: 520, z: 1.35 + ease(f, a, q, 0, 0.08) } : f < ans ? { x: 600, y: 520, z: 1.4 + ease(f, q, ans, 0, 0.08) } : { x: 1300, y: 520, z: 1.55 + ease(f, ans, E("stick4") + 14, 0, 0.12) };
  return <g transform={`translate(960 540) scale(${cam.z}) translate(${-cam.x} ${-cam.y})`}><Tarmac f={f} /><g transform="translate(940 360) scale(1.3)"><JetSide f={f} run={false} gear={1} /></g>
    <g transform="translate(580 560)"><Bust f={two} kind="cop" m={mouthOf("cop", f)} mood={{ joy: f > q ? 0.7 : 0.5, lookX: 1, brow: f > at("stick3", "kilos") ? 1 : 0 }} /></g>
    <g transform="translate(1330 560)"><Bust f={two} kind="crew" m={mouthOf("crew", f)} mood={f < q ? { joy: 1, lookX: -0.8 } : { worry: 0.55 * (1 - shrug), joy: shrug * 0.8, lookX: f > ans && f < T("stick4") ? Math.sign(Math.sin(f / 4)) : -0.5, lookY: -0.4 * (1 - shrug), sweat: f > ans ? 1 : 0 }} />
      <Arm side={-1} hx={-230} hy={f < q ? 215 : 300 - shrug * 60} sleeve="#e98a2e" skin={skinOf("crew")}><g transform={`translate(-250 ${f < q ? 145 : 230 - shrug * 60}) rotate(-7)`} filter="url(#paper)"><rect x={-130} y={-110} width={260} height={190} rx={8} fill={C.cream} /><text textAnchor="middle" y={-50} fill={C.navy} style={font(30)}>FUEL</text><text textAnchor="middle" y={26} fill={C.red} style={font(66)}>22,300</text></g></Arm>
      <Arm side={1} hx={260 + shrug * 30} hy={480 - thumbs * 260 - shrug * 130} sleeve="#e98a2e" skin={skinOf("crew")} /></g></g>;
};

export const Pounds: React.FC<S> = ({ f }) => {
  const a = T("math1"), s = at("math1", "pounds"), hit = ease(f, s, s + 5);
  return <g transform={f >= s + 4 && f < s + 12 ? shake(f, 12) : ""}><Sky f={0} cols={["#e7b65a", "#efc877", "#f6dc9f"]} /><g transform={`translate(960 480) rotate(-3) scale(${1 + ease(f, a, s + 60, 0, 0.08)})`}><g filter="url(#paper)"><rect x={-560} y={-270} width={1120} height={540} rx={10} fill={C.cream} /></g><text textAnchor="middle" y={-150} fill={C.navy} style={font(58)}>FUEL ON BOARD</text><text x={-470} y={90} fill={C.navy} style={font(190)}>22,300</text>
    <text x={330} y={90} fill="#7d8896" style={font(130)}>kg</text><path d="M 312 46 L 510 46" stroke={C.red} strokeWidth={20} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ease(f, a, a + 7)} opacity={f >= a ? 1 : 0} />
    {f >= s && <g transform={`translate(330 170) rotate(-9) scale(${3 - 2 * hit})`} opacity={hit}><rect x={-250} y={-76} width={500} height={152} rx={14} fill={C.cream} stroke={C.red} strokeWidth={14} /><text textAnchor="middle" y={36} fill={C.red} style={font(100, 900)}>POUNDS</text></g>}</g></g>;
};
export const Fleet: React.FC<S> = ({ f }) => {
  const kg = at("math2", "kilograms"), lb = at("math2", "pounds"), rest = at("math2", "rest");
  return <g transform={`translate(960 540) scale(${1.06 - ease(f, T("math2"), lb, 0, 0.06)}) translate(-960 -540)`}><Tarmac f={f} />
    {[[1480, 300, 0.42, 0], [1480, 560, 0.5, 1], [1430, 830, 0.58, 2]].map(([x, y, s, i]) => <g key={i} transform={`translate(${x + (1 - ease(f, rest - 6 + i * 4, rest + 12 + i * 4)) * 1100} ${y})`}><g transform={`scale(${s})`}><JetSide f={f} run={false} gear={1} /></g><Sign f={f} from={lb - 2 + i * 3} x={0} y={-130 * s - 10} text="POUNDS" size={40} bg={C.red} rot={2} /></g>)}
    <g transform="translate(540 600) scale(1.02)"><JetSide f={f} run={false} gear={1} /></g><Sign f={f} from={T("math2") + 4} to={kg - 1} x={520} y={370} text="BRAND NEW" size={54} bg={C.teal} /><Sign f={f} from={kg - 1} x={520} y={370} text="KILOGRAMS" size={62} bg={C.teal} /></g>;
};
/** blueprint explainer: 1 kg against 1 lb on a balance, then the fuel tank */
const mono = (s: number) => ({ font: `700 ${s}px Menlo, monospace` });
export const Blueprint: React.FC<S> = ({ f }) => {
  const a = T("math3") - 4, b = at("math3", "took") - 8, w = at("math3", "half"), tip = ease(f, a + 14, w + 4) * 13 + Math.sin(Math.max(0, f - w) / 4) * 3 * Math.exp(-Math.max(0, f - w) / 14), dash = (x: number, y: number) => ({ pathLength: 1, strokeDasharray: 1, strokeDashoffset: 1 - ease(f, x, y) });
  const fill = ease(f, b + 8, at("math3", "fuel") + 10, 0, 0.4536), X = 560, Y = 400, TW = 800, TH = 440, lvl = Y + TH * (1 - fill), wave = Array.from({ length: 41 }, (_, i) => `${X + (i * TW) / 40} ${(lvl + Math.sin(i / 3 + f / 5) * 7).toFixed(1)}`).join(" L ");
  const rad = (tip * Math.PI) / 180, lx = 960 - Math.cos(rad) * 400, ly = 330 + Math.sin(rad) * 400, rx = 960 + Math.cos(rad) * 400, ry = 330 - Math.sin(rad) * 400;
  return <g><defs><radialGradient id="bp"><stop offset="0" stopColor="#1f549a" /><stop offset="1" stopColor="#0c2a57" /></radialGradient><pattern id="g40" width={40} height={40} patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#8fc1ff" strokeOpacity={0.15} strokeWidth={2} /></pattern><clipPath id="tank"><rect x={X} y={Y} width={TW} height={TH} rx={60} /></clipPath></defs>
    <rect width={W} height={H} fill="url(#bp)" /><rect width={W} height={H} fill="url(#g40)" />
    {f < b ? <g fill="none" stroke="#eaf4ff" strokeWidth={7} strokeLinejoin="round" transform={`translate(960 500) scale(${1 + ease(f, a, b, 0, 0.07)}) translate(-960 -500)`}><path d="M 960 330 V 830 M 800 830 H 1120" {...dash(a, a + 12)} /><circle cx={960} cy={330} r={16} fill="#eaf4ff" /><path d={`M ${lx} ${ly} L ${rx} ${ry}`} strokeWidth={11} {...dash(a + 4, a + 14)} />
      {([[lx, ly, 170, "1 kg", "#7ef0c1"], [rx, ry, 170 * Math.cbrt(0.4536), "1 lb", "#ffb86b"]] as [number, number, number, string, string][]).map(([x, y, s, t, c], i) => <g key={t} opacity={ease(f, a + 8, a + 16)}><path d={`M ${x} ${y} L ${x - 130} ${y + 170} H ${x + 130} Z`} strokeWidth={4} /><rect x={x - s / 2} y={y + 166 - s} width={s} height={s} fill={c} stroke="#eaf4ff" strokeWidth={5} /><text x={x} y={y + 235} textAnchor="middle" stroke="none" fill={c} style={mono(58)}>{t}</text>{i === 1 && f > w && <text x={x} y={y - 50} textAnchor="middle" stroke="none" fill={c} style={mono(44)}>0.45 kg</text>}</g>)}</g>
      : <g><g transform="translate(960 190) scale(.62)" fill="none" stroke="#eaf4ff" strokeWidth={5}><path d={JET.fin} {...dash(b, b + 12)} /><path d={JET.body} {...dash(b, b + 14)} /><path d={JET.wing} fill="#f2c14e" fillOpacity={0.5} {...dash(b + 3, b + 15)} /><path d={JET.engine} {...dash(b + 4, b + 14)} /></g>
        <g clipPath="url(#tank)"><rect x={X} y={Y} width={TW} height={TH} fill="#0c2a57" opacity={0.7} /><path d={`M ${wave} L ${X + TW} ${Y + TH} L ${X} ${Y + TH} Z`} fill="#ffb86b" /></g><rect x={X} y={Y} width={TW} height={TH} rx={60} fill="none" stroke="#eaf4ff" strokeWidth={9} {...dash(b + 4, b + 18)} />
        <g fill="#7ef0c1" opacity={ease(f, b + 10, b + 18)}><path d={`M ${X - 60} ${Y + 6} H ${X + TW + 20}`} stroke="#7ef0c1" strokeWidth={6} strokeDasharray="20 14" /><text x={X + TW + 40} y={Y + 4} style={mono(34)}>NEEDED</text><text x={X + TW + 40} y={Y + 54} style={mono(46)}>22,300 kg</text></g>
        <g fill="#ffb86b" opacity={ease(f, b + 18, b + 26)}><text x={X - 30} y={lvl - 2} textAnchor="end" style={mono(34)}>ON BOARD</text><text x={X - 30} y={lvl + 48} textAnchor="end" style={mono(46)}>{(Math.round(fill * 223) * 100).toLocaleString("en-US")} kg</text></g></g>}
  </g>;
};
export { DUSK, Tarmac };
