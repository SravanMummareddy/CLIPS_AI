// One story beat ("the airliner was now a glider") drawn in three flat styles, so they can be compared fairly.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { H, JET, PaperDefs, Say, W, ease, onTwos, pop, rnd } from "./lib";

export const GLIDE_FRAMES = 165;
const START = 8, STOP = 76; // STOP: the word "stopped"
const puff = (f: number, i: number, r = 1) => { const t = ((f + i * 9) % 36) / 36, born = f - t * 36; return born > STOP ? null : { x: -20 - t * 330, y: 80 - t * 24 + rnd(i) * 14, r: (12 + t * 34) * r, o: 1 - t }; };

const Cloud: React.FC<{ x: number; y: number; s: number; c?: string }> = ({ x, y, s, c = "#fffaf0" }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} filter="url(#paper)"><path fill={c} d="M-170 50 C-230 50 -230 -20 -165 -20 C-160 -80 -70 -95 -45 -45 C-20 -105 85 -95 85 -30 C150 -45 190 45 120 50 Z" /></g>
);

// ---------- paper cutout ----------
export const PaperGlide: React.FC = () => {
  const real = useCurrentFrame(), f = onTwos(real);
  const drop = ease(f, STOP, GLIDE_FRAMES, 0, 1), zoom = 1 + ease(real, 0, GLIDE_FRAMES, 0, 0.16);
  const tilt = ease(f, STOP, STOP + 40, -1.5, 7), bob = Math.sin(f / 11) * 9;
  const hills = (y: number, amp: number, k: number, off: number) => {
    let d = `M -300 ${H + 260}`; for (let x = -300; x <= W + 300; x += 60) d += ` L ${x} ${y + Math.sin((x + off) / k) * amp + Math.sin((x + off) / (k * 0.37)) * amp * 0.35}`; return d + ` L ${W + 300} ${H + 260} Z`; };
  const wrap = (x: number, w: number) => ((x % w) + w) % w;
  return (
    <AbsoluteFill style={{ background: "#f4b183" }}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}><PaperDefs />
        <g transform={`translate(${W / 2} ${H / 2}) scale(${zoom}) translate(${-W / 2} ${-H / 2 - drop * 40})`}>
          {["#f7c59b", "#f9d7ae", "#fbe6c4"].map((c, i) => <path key={c} filter="url(#paperBig)" fill={c} d={hills(250 + i * 170, 26, 300, i * 400 + f)} />)}
          <g filter="url(#paper)"><circle cx={1480} cy={270} r={120} fill="#f26b4e" /></g>
          <Cloud x={wrap(1500 - f * 2, 2500) - 280} y={200} s={0.8} c="#fff3df" /><Cloud x={wrap(600 - f * 2, 2500) - 280} y={330} s={0.62} c="#fff3df" />
          <g transform={`translate(0 ${-drop * 120})`}>
            <path filter="url(#paperBig)" fill="#7a9e87" d={hills(850, 34, 260, f * 3)} />
            <path filter="url(#paperBig)" fill="#e0b04f" d={hills(950, 24, 340, f * 5 + 200)} />
            {Array.from({ length: 7 }, (_, i) => { const x = wrap(i * 380 - f * 5, 2660) - 300; return <g key={i} transform={`translate(${x} ${965 + (i % 3) * 16})`} filter="url(#paperFlat)"><path d="M0 0 L30 -78 L60 0 Z" fill="#2f5d50" /><path d="M42 6 L66 -54 L92 6 Z" fill="#3d7563" /></g>; })}
            <path filter="url(#paperBig)" fill="#c2543d" d={hills(1080, 20, 420, f * 8 + 900)} />
          </g>
          <g transform={`translate(${900 + ease(f, 0, 60, -60, 0)} ${450 + bob + drop * 120}) rotate(${tilt}) scale(1.22)`}>
            {Array.from({ length: 5 }, (_, i) => puff(f, i)).map((p, i) => p && <circle key={i} cx={p.x} cy={p.y} r={p.r} fill="#fffaf0" opacity={p.o} filter="url(#paperFlat)" />)}
            <g filter="url(#paper)"><path d={JET.tail} fill="#a8382b" /></g>
            <g filter="url(#paper)"><path d={JET.fin} fill="#d94f3d" /></g>
            <g filter="url(#paper)"><path d={JET.body} fill="#fffaf0" /><path d={JET.belly} fill="#c9d3dc" /><path d="M -400 -4 L 404 -4 L 400 10 L -410 10 Z" fill="#d94f3d" />
              {JET.windows.map((x) => <rect key={x} x={x} y={-32} width={12} height={17} rx={5} fill="#2d4059" />)}<path d={JET.cockpit} fill="#2d4059" /></g>
            <g filter="url(#paper)"><path d={JET.wing} fill="#aab7c4" /></g>
            <g filter="url(#paper)"><path d={JET.engine} fill="#3b4a63" /><ellipse cx={104} cy={82} rx={9} ry={24} fill="#151a28" /></g>
          </g>
          <Cloud x={wrap(2100 - f * 13, 3200) - 500} y={830} s={1.5} />
        </g>
        {f >= STOP && <g transform={`translate(1480 790) rotate(${4 + (1 - pop(f, STOP)) * 20}) scale(${pop(f, STOP)})`} filter="url(#paper)">
          <rect x={-190} y={-62} width={380} height={124} rx={8} fill="#2d4059" /><text textAnchor="middle" y={17} fill="#fffaf0" style={{ font: "800 50px 'Avenir Next', Arial" }}>ENGINES OFF</text></g>}
      </svg><Say id="glide" at={START} />
    </AbsoluteFill>
  );
};

// ---------- blueprint ----------
const mono = (s: number, w = 600) => ({ font: `${w} ${s}px Menlo, monospace` });
export const BlueprintGlide: React.FC = () => {
  const f = useCurrentFrame(), draw = (a: number, b: number) => ({ pathLength: 1, strokeDasharray: 1, strokeDashoffset: 1 - ease(f, a, b) });
  const off = f >= STOP, tilt = ease(f, STOP, STOP + 45, 0, 6), z = 1 + ease(f, 0, GLIDE_FRAMES, 0, 0.1), path = ease(f, STOP + 14, GLIDE_FRAMES - 20);
  const Arrow: React.FC<{ x: number; y: number; dx: number; dy: number; t: string; c: string; k: number; tx: number; ty: number }> = ({ x, y, dx, dy, t, c, k, tx, ty }) => k < 0.02 ? null : (
    <g stroke={c} fill={c} strokeWidth={7}><line x1={x} y1={y} x2={x + dx * k} y2={y + dy * k} markerEnd="url(#ah)" /><text x={x + dx + tx} y={y + dy + ty} stroke="none" opacity={k} style={mono(30, 700)}>{t}</text></g>);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 45%, #1d4f91, #0c2a57)" }}>
      <svg width={W} height={H}>
        <defs><pattern id="g" width={40} height={40} patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#8fc1ff" strokeOpacity={0.13} /></pattern>
          <pattern id="G" width={200} height={200} patternUnits="userSpaceOnUse"><rect width={200} height={200} fill="url(#g)" /><path d="M200 0H0V200" fill="none" stroke="#8fc1ff" strokeOpacity={0.3} strokeWidth={2} /></pattern>
          <marker id="ah" markerUnits="userSpaceOnUse" markerWidth={36} markerHeight={36} refX={10} refY={18} orient="auto"><path d="M0 4 L32 18 L0 32 Z" fill="context-stroke" /></marker></defs>
        <g transform={`translate(960 540) scale(${z}) translate(-960 -540)`}>
          <rect x={-200} y={-200} width={W + 400} height={H + 400} fill="url(#G)" />
          <path d="M 250 800 L 1690 920" fill="none" stroke="#ffd166" strokeWidth={5} strokeDasharray="18 14" style={{ clipPath: `inset(0 ${100 - path * 100}% 0 0)` }} />
          <g opacity={ease(f, STOP + 45, STOP + 60)} fill="#ffd166"><text x={1010} y={1000} style={mono(32, 700)}>about 12 forward : 1 down</text></g>
          <g transform={`translate(930 470) rotate(${tilt}) scale(1.25)`} fill="none" stroke="#eaf4ff" strokeWidth={3.5} strokeLinejoin="round">
            <path d={JET.fin} {...draw(6, 26)} /><path d={JET.tail} {...draw(10, 28)} /><path d={JET.body} {...draw(0, 30)} fill="#1a4a89" fillOpacity={0.6} />
            {JET.windows.map((x, i) => <rect key={x} x={x} y={-30} width={11} height={16} rx={4} strokeWidth={2} opacity={ease(f, 18 + i * 0.6, 22 + i * 0.6)} />)}
            <path d={JET.cockpit} {...draw(22, 34)} /><path d={JET.wing} {...draw(14, 34)} fill="#1a4a89" fillOpacity={0.85} />
            <path d={JET.engine} {...draw(20, 38)} fill={off ? "#ff5d5d" : "#1a4a89"} fillOpacity={off ? 0.55 : 0.9} stroke={off ? "#ff8a8a" : "#eaf4ff"} />
          </g>
          <Arrow x={930} y={380} dx={0} dy={-190} t="LIFT" c="#7ef0c1" k={ease(f, 34, 46)} tx={26} ty={64} />
          <Arrow x={860} y={560} dx={0} dy={190} t="WEIGHT" c="#ffb86b" k={ease(f, 38, 50)} tx={-160} ty={10} />
          <Arrow x={395} y={430} dx={-190} dy={0} t="DRAG" c="#c8b6ff" k={ease(f, 42, 54)} tx={0} ty={-34} />
          <Arrow x={1460} y={490} dx={210} dy={0} t="THRUST" c="#7cc7ff" k={ease(f, 46, 58) * (1 - ease(f, STOP, STOP + 10))} tx={-130} ty={-36} />
          {off && <g transform={`translate(1480 500) scale(${pop(f, STOP + 8)})`} fill="#ff8a8a"><text style={mono(44, 800)}>THRUST = 0</text></g>}
          <g stroke="#8fc1ff" strokeWidth={2} fill="#bfdcff" opacity={ease(f, 30, 44)}><line x1={385} y1={215} x2={385} y2={160} /><line x1={1440} y1={420} x2={1440} y2={160} /><line x1={385} y1={180} x2={1440} y2={180} /><text x={985} y={150} stroke="none" style={mono(26)}>TWIN-ENGINE AIRLINER, SIDE VIEW</text></g>
        </g>
      </svg><Say id="glide" at={START} />
    </AbsoluteFill>
  );
};

// ---------- whiteboard ----------
export const WhiteboardGlide: React.FC = () => {
  const f = useCurrentFrame(), boil = Math.floor(f / 5) % 3, draw = (a: number, b: number) => ({ pathLength: 1, strokeDasharray: 1, strokeDashoffset: 1 - ease(f, a, b, 0, 1, (t) => t), opacity: f >= a ? 1 : 0 });
  const tip = (x: number) => ease(f, STOP + 20, GLIDE_FRAMES - 30, 0, 1) >= x;
  return (
    <AbsoluteFill style={{ background: "#fbfbf8" }}>
      <svg width={W} height={H}>
        <defs><filter id="wob" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves={2} seed={boil + 1} /><feDisplacementMap in="SourceGraphic" scale={9} /></filter></defs>
        <g filter="url(#wob)" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth={9} stroke="#23242a">
          <g transform="translate(800 400) scale(1.2)">
            <path d={JET.fin} {...draw(16, 28)} fill="#ffd9d2" fillOpacity={ease(f, 26, 34)} /><path d={JET.body} {...draw(0, 26)} /><path d={JET.wing} {...draw(24, 38)} fill="#fbfbf8" /><path d={JET.cockpit} {...draw(34, 40)} strokeWidth={6} />
            {JET.windows.filter((_, i) => i % 2 === 0).map((x, i) => <circle key={x} cx={x + 6} cy={-22} r={8} strokeWidth={5} {...draw(30 + i * 1.5, 34 + i * 1.5)} />)}
            <path d={JET.engine} {...draw(38, 50)} fill="#fbfbf8" />
            <g stroke="#e23d3d" strokeWidth={14}><path d="M 0 40 L 104 124" {...draw(STOP, STOP + 6)} /><path d="M 104 40 L 0 124" {...draw(STOP + 6, STOP + 12)} /></g>
          </g>
          <path d="M 1330 440 C 1480 480 1560 620 1640 790" stroke="#2f6fde" strokeWidth={12} {...draw(STOP + 20, GLIDE_FRAMES - 34)} /><path d="M 1570 760 L 1644 800 L 1676 722" stroke="#2f6fde" strokeWidth={12} {...draw(GLIDE_FRAMES - 34, GLIDE_FRAMES - 26)} />
          <path d="M 180 900 C 600 880 1200 915 1760 892" {...draw(8, 40)} />
          {[260, 420, 1180].map((x, i) => <path key={x} d={`M ${x} 895 L ${x} 840 M ${x} 840 C ${x - 60} 840 ${x - 44} 760 ${x} 762 C ${x + 44} 760 ${x + 60} 840 ${x} 840`} stroke="#3a9a5b" strokeWidth={8} {...draw(44 + i * 6, 56 + i * 6)} />)}
        </g>
        <g fill="#23242a" style={{ font: "400 66px 'Marker Felt', 'Comic Sans MS', cursive" }}>
          <text x={560} y={720} fill="#e23d3d" opacity={f > STOP + 14 ? 1 : 0}>{"no engines!".slice(0, Math.max(0, Math.floor((f - STOP - 14) / 1.6)))}</text>
          <text x={1290} y={990} fill="#2f6fde" opacity={tip(0.5) ? 1 : 0}>just gliding...</text>
        </g>
      </svg><Say id="glide" at={START} />
    </AbsoluteFill>
  );
};
