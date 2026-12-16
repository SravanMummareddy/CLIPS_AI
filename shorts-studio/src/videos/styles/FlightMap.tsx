import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { geoConicEqualArea, geoPath, geoInterpolate } from "d3-geo";
import { feature } from "topojson-client";
import world from "world-atlas/countries-50m.json";
import lakes from "./lakes.json";
import { H, PaperDefs, Say, W, ease, pop } from "./lib";

export const MAP_FRAMES = 185;
const OUT = 98, TURN = 132; // "ran out", "they turned"
export const proj = geoConicEqualArea().parallels([46, 58]).rotate([95, 0]).center([0, 50.2]).scale(2750).translate([W / 2, H / 2]);
const path = geoPath(proj), fc: any = feature(world as any, (world as any).objects.countries);
const country = (n: string) => path(fc.features.find((x: any) => x.properties.name === n)) ?? "";
export const CANADA = country("Canada"), USA = country("United States of America"), LAKES = (lakes as any).features.map((l: any) => path(l) ?? "");
export const P = { mtl: [-73.74, 45.47], ott: [-75.67, 45.32], red: [-93.79, 51.07], gim: [-97.04, 50.63], edm: [-113.58, 53.31] } as Record<string, [number, number]>;
export const xy = (p: [number, number]) => proj(p)!;
export const arc = (a: [number, number], b: [number, number], n = 40) => { const g = geoInterpolate(a, b); return Array.from({ length: n + 1 }, (_, i) => xy(g(i / n) as [number, number])); };
const flown = [...arc(P.mtl, P.ott, 6), ...arc(P.ott, P.red, 60)], planned = arc(P.red, P.edm, 50), glide = arc(P.red, P.gim, 24);
export const d = (pts: number[][]) => "M" + pts.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join("L");
export const along = (pts: number[][], t: number) => { const i = Math.min(pts.length - 2, Math.floor(t * (pts.length - 1))), u = t * (pts.length - 1) - i, [a, b] = [pts[i], pts[i + 1]]; return { x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u, a: (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI }; };

export const FlightMap: React.FC = () => {
  const f = useCurrentFrame(), t1 = ease(f, 12, OUT, 0, 1, (t) => t), t2 = ease(f, TURN, MAP_FRAMES - 12, 0, 0.72); // stops short so the Gimli pin stays visible
  const p = t2 > 0 ? along(glide, t2) : along(flown, t1), prev = along(flown, 1).a, first = along(glide, 0).a, turn = ease(f, TURN - 12, TURN + 4);
  const diff = ((first - prev + 540) % 360) - 180, ang = t2 > 0 ? p.a : prev * (t1 >= 1 ? 1 : 0) + (t1 < 1 ? p.a : 0) + diff * turn * (t2 > 0 ? 0 : 1);
  const z = 1.02 + ease(f, 60, TURN + 16, 0, 2.5), k = ease(f, 60, TURN + 10), target = [(xy(P.red)[0] + xy(P.gim)[0]) / 2, (xy(P.red)[1] + xy(P.gim)[1]) / 2];
  const cx = W / 2 + (target[0] - W / 2) * k, cy = H / 2 + (target[1] - H / 2) * k, s = 1 / Math.sqrt(z);
  const Pin: React.FC<{ at: [number, number]; name: string; from: number; c?: string; dx?: number; dy?: number; anchor?: "start" | "middle" | "end" }> = ({ at, name, from, c = "#2d4059", dx = 0, dy = -62, anchor = "middle" }) => { const [x, y] = xy(at), q = pop(f, from); return f < from ? null : (
    <g transform={`translate(${x} ${y}) scale(${q * s * 1.05})`}><g filter="url(#paperFlat)"><path d="M0 0 C-8 -18 -20 -26 -20 -40 A20 20 0 1 1 20 -40 C20 -26 8 -18 0 0Z" fill={c} /><circle cy={-40} r={8} fill="#fffaf0" /></g>
      <text x={dx} y={dy - 12} textAnchor={anchor} fill="#22304a" stroke="#fff6e2" strokeWidth={10} paintOrder="stroke" style={{ font: "800 46px 'Avenir Next', Arial" }}>{name}</text></g>); };
  return (
    <AbsoluteFill style={{ background: "#5fa3b5", perspective: 1900 }}>
      <svg width={W} height={H} style={{ overflow: "visible", transform: `rotateX(${ease(f, 50, TURN + 10, 0, 24)}deg)`, transformOrigin: "50% 60%" }}><PaperDefs />
        <g transform={`translate(${W / 2} ${H / 2}) scale(${z}) translate(${-cx} ${-cy})`}>
          <rect x={-1500} y={-1500} width={W + 3000} height={H + 3000} fill="#6fb1c2" />
          <g filter="url(#paperBig)"><path d={USA} fill="#e8c98a" /></g><g filter="url(#paperBig)"><path d={CANADA} fill="#f4e3bd" /></g>
          {LAKES.map((l: string, i: number) => <path key={i} d={l} fill="#5fa3b5" stroke="#3f8092" strokeWidth={1.2} />)}
          <text x={xy([-104, 57])[0]} y={xy([-104, 57])[1]} textAnchor="middle" fill="#b8925a" opacity={1 - k} style={{ font: "800 72px 'Avenir Next', Arial", letterSpacing: 26 }}>CANADA</text>
          <path d={d([...flown, ...planned])} fill="none" stroke="#2d4059" strokeOpacity={0.4} strokeWidth={6 * s} strokeDasharray={`${14 * s} ${13 * s}`} opacity={ease(f, 10, 26)} />
          <path d={d(flown)} fill="none" stroke="#d94f3d" strokeWidth={11 * s} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - t1} />
          {t2 > 0 && <path d={d(glide)} fill="none" stroke="#f08a24" strokeWidth={11 * s} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - t2} />}
          <Pin at={P.mtl} name="Montreal" from={4} dy={-62} /><Pin at={P.edm} name="Edmonton" from={34} /><Pin at={P.red} name="Red Lake" from={OUT + 4} c="#d94f3d" dx={34} dy={-28} anchor="start" /><Pin at={P.gim} name="Gimli" from={TURN + 8} c="#2f7f5f" dx={-34} dy={-28} anchor="end" />
          <g transform={`translate(${p.x} ${p.y}) rotate(${ang}) scale(${0.62 * s})`} filter="url(#paperFlat)"><path d="M92 0 C92 -13 64 -16 44 -16 L14 -16 L-26 -92 L-50 -92 L-28 -15 L-66 -13 L-88 -42 L-104 -42 L-92 0 L-104 42 L-88 42 L-66 13 L-28 15 L-50 92 L-26 92 L14 16 L44 16 C64 16 92 13 92 0Z" fill="#fffaf0" stroke="#22304a" strokeWidth={5} /></g>
          {f >= OUT && f < TURN + 6 && <g transform={`translate(${xy(P.red)[0]} ${xy(P.red)[1] + 92 * s}) scale(${pop(f, OUT) * s * (1 - ease(f, TURN - 4, TURN + 6))})`} filter="url(#paperFlat)"><rect x={-155} y={-40} width={310} height={80} rx={8} fill="#d94f3d" /><text textAnchor="middle" y={15} fill="#fffaf0" style={{ font: "800 42px 'Avenir Next', Arial" }}>NO FUEL</text></g>}
        </g></svg><Say id="map" at={8} />
    </AbsoluteFill>
  );
};
