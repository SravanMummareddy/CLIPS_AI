import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { H, PaperDefs, Say, W, ease, pop } from "./lib";

export const GRAPH_FRAMES = 150;
const NEED = 22300, HAD = 10115, BASE = 880, PX = 0.0285; // px per kg; HAD = 22,300 lb
const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
const font = (s: number, w = 800) => ({ font: `${w} ${s}px 'Avenir Next', Arial, sans-serif` });
export const Graph: React.FC = () => {
  const f = useCurrentFrame(), a = ease(f, 26, 62), b = ease(f, 88, 112), z = 1 + ease(f, 84, 130, 0, 0.12), yn = BASE - NEED * PX, yh = BASE - HAD * PX;
  const Bar: React.FC<{ x: number; v: number; c: string; name: string; k: number }> = ({ x, v, c, name, k }) => { const h = v * PX * k; return <g>
    {k > 0.01 && <g filter="url(#paper)"><rect x={x} y={BASE - h} width={300} height={h} fill={c} /></g>}
    <text x={x + 150} y={BASE - h - 28} textAnchor="middle" fill={c} opacity={Math.min(1, k * 5)} style={font(64)}>{fmt(v * k)} kg</text>
    <text x={x + 150} y={BASE + 66} textAnchor="middle" fill="#2d4059" style={font(44, 700)}>{name}</text></g>; };
  return (
    <AbsoluteFill style={{ background: "#fbf0d9" }}><svg width={W} height={H}><PaperDefs />
      <g transform={`translate(1150 700) scale(${z}) translate(-1150 -700)`}>
        <rect x={-100} y={-100} width={W + 200} height={H + 200} fill="#fbf0d9" filter="url(#paperBig)" />
        <text x={960} y={122} textAnchor="middle" fill="#2d4059" style={font(60)}>Fuel for the flight</text>
        {[0, 5000, 10000, 15000, 20000].map((t, i) => <g key={t} opacity={ease(f, i * 3, 10 + i * 3)}><line x1={330} x2={330 + 1260 * ease(f, i * 3, 20 + i * 3)} y1={BASE - t * PX} y2={BASE - t * PX} stroke="#2d4059" strokeOpacity={t ? 0.18 : 0.9} strokeWidth={t ? 3 : 6} /><text x={308} y={BASE - t * PX + 12} textAnchor="end" fill="#2d4059" style={font(34, 600)}>{fmt(t)}</text></g>)}
        <Bar x={500} v={NEED} c="#2f7f86" name="Needed" k={a} /><Bar x={1080} v={HAD} c="#d94f3d" name="On board" k={b} />
        {b > 0.9 && <g opacity={ease(f, 108, 116)}><rect x={1080} y={yn} width={300} height={yh - yn - 108} fill="none" stroke="#d94f3d" strokeWidth={6} strokeDasharray="18 14" />
          <g transform={`translate(1230 ${yn + 105}) rotate(-4) scale(${pop(f, 112)})`} filter="url(#paper)"><rect x={-165} y={-44} width={330} height={88} rx={8} fill="#2d4059" /><text textAnchor="middle" y={16} fill="#fffaf0" style={font(44)}>MISSING</text></g></g>}
      </g></svg><Say id="graph" at={8} /></AbsoluteFill>
  );
};
