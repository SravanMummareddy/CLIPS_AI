import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { H, PaperDefs, Say, W, ease } from "./lib";
import { FLOOR, PIVOT, PLANK, simulate } from "./sim";

export const PHYSICS_FRAMES = 160;
const { out } = simulate(PHYSICS_FRAMES);
export const Physics: React.FC = () => {
  const f = useCurrentFrame(), z = 1 + ease(f, 0, PHYSICS_FRAMES, 0, 0.07);
  return (
    <AbsoluteFill style={{ background: "#f3d9b1" }}><svg width={W} height={H}><PaperDefs />
      <g transform={`translate(960 900) scale(${z}) translate(-960 -900)`}>
        <rect x={-100} y={-100} width={W + 200} height={H + 200} fill="#f6dfb9" filter="url(#paperBig)" />
        <g filter="url(#paperBig)"><circle cx={960} cy={420} r={370} fill="#fbeccd" /></g>
        <rect x={-100} y={FLOOR} width={W + 200} height={400} fill="#7a9e87" filter="url(#paperBig)" />
        <g filter="url(#paper)"><path d={`M ${PIVOT.x} ${PIVOT.y + 14} L ${PIVOT.x + 92} ${FLOOR + 6} L ${PIVOT.x - 92} ${FLOOR + 6} Z`} fill="#2d4059" /></g>
        {out[Math.min(f, out.length - 1)].map((p) => (
          <g key={p.id} transform={`translate(${p.x} ${p.y}) rotate(${(p.a * 180) / Math.PI})`} filter="url(#paperFlat)">
            {p.kind === "plank" ? <rect x={-PLANK.w / 2} y={-PLANK.h / 2} width={PLANK.w} height={PLANK.h} rx={6} fill="#a8643a" /> : <>
              <rect x={-p.s / 2} y={-p.s / 2} width={p.s} height={p.s} rx={8} fill={p.kind === "kg" ? "#d94f3d" : "#3f7cac"} /><rect x={-p.s / 2 + 11} y={-p.s / 2 + 11} width={p.s - 22} height={p.s - 22} rx={5} fill="none" stroke="#fffaf0" strokeOpacity={0.55} strokeWidth={4} />
              <text textAnchor="middle" y={p.s * 0.13} fill="#fffaf0" style={{ font: `800 ${p.s * 0.36}px 'Avenir Next', Arial` }}>1 {p.kind}</text></>}
          </g>))}
        <g filter="url(#paperFlat)"><circle cx={PIVOT.x} cy={PIVOT.y} r={15} fill="#f2c14e" /></g>
      </g></svg><Say id="physics" at={8} /></AbsoluteFill>
  );
};
