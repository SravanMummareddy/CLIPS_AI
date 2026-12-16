// The Gimli Glider, 1920x1080: scene list, paper-tear transitions, captions and the final sound mix.
import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import { PaperDefs } from "../styles/lib";
import { Alarm, Blueprint, Dipstick, Fleet, FlightMapScene, FuelDeal, Hook, Panel, Pounds, Title, Twice } from "./acts1";
import { Bigger, Boys, Checklist, DarkCockpit, EnginesStop, Glider, Landing, Luck, Question, RaceDay, Slip, SlipTalk, Trained, Years } from "./acts2";
import { C, E, GIMLI_FRAMES, H, LINES, T, W, Who, at, ease, font, rnd } from "./kit";
export { GIMLI_FRAMES };

/** [first frame, scene, tear?]: `tear` wipes a torn sheet across the cut */
export const SCENES: [number, string, (f: number) => React.ReactNode, boolean?][] = [
  [0, "hook", (f) => <Hook f={f} />], [E("hook2") + 8, "alarm", (f) => <Alarm f={f} />], [T("hook5") - 6, "twice", (f) => <Twice f={f} />], [E("hook5") + 8, "title", (f) => <Title f={f} />, true],
  [T("map1") - 12, "map1", (f) => <FlightMapScene f={f} leg={1} />, true], [T("map2") - 5, "gauges", (f) => <Panel f={f} mode="fuel" />], [T("stick1") - 7, "stick", (f) => <Dipstick f={f} />, true], [T("stick2") - 5, "deal", (f) => <FuelDeal f={f} />],
  [T("math1") - 6, "pounds", (f) => <Pounds f={f} />], [T("math2") - 5, "fleet", (f) => <Fleet f={f} />], [T("math3") - 5, "blueprint", (f) => <Blueprint f={f} />, true],
  [T("out1") - 14, "engines", (f) => <EnginesStop f={f} />, true], [T("out3") - 6, "dark", (f) => <DarkCockpit f={f} />], [T("out5") - 6, "screens", (f) => <Panel f={f} mode="out" />], [at("out5", "giant") - 8, "glider", (f) => <Glider f={f} />], [T("out6") - 6, "checklist", (f) => <Checklist f={f} />],
  [T("luck1") - 6, "luck", (f) => <Luck f={f} />], [T("luck2") - 5, "bigger", (f) => <Bigger f={f} />], [T("gim1") - 8, "map2", (f) => <FlightMapScene f={f} leg={2} />, true], [T("gim2") - 5, "trained", (f) => <Trained f={f} />],
  [T("gim3") + 2, "race", (f) => <RaceDay f={f} />], [T("race2") - 18, "boys", (f) => <Boys f={f} />], [T("slip1") - 7, "slip", (f) => <Slip f={f} />], [T("slip2") - 5, "sliptalk", (f) => <SlipTalk f={f} />],
  [T("land1") - 12, "landing", (f) => <Landing f={f} />], [T("end1") - 10, "years", (f) => <Years f={f} />, true], [T("end2") - 8, "question", (f) => <Question f={f} />]];

const Tear: React.FC<{ f: number; cut: number; i: number }> = ({ f, cut, i }) => { // sheet fully covers the frame on the cut itself
  const k = ease(f, cut - 8, cut + 8, 0, 1, (t) => t); if (f <= cut - 8 || f >= cut + 8) return null;
  const x = -2700 + k * 5400 - 960 + 960, edge = (s: number) => Array.from({ length: 15 }, (_, j) => `${s * (1180 + rnd(i * 20 + j) * 80)} ${-120 + j * 95}`);
  return <g transform={`translate(${960 + x * 0.9} 0)`} filter="url(#paper)"><path d={`M ${edge(-1).join(" L ")} L ${edge(1).reverse().join(" L ")} Z`} fill={[C.red, C.gold, C.teal, "#e98a2e", C.navy][i % 5]} /></g>;
};

const CAP: Record<Who, string> = { narr: C.cream, cap: "#9fd4ff", cop: "#ffd166", crew: "#ffb37a", kid: "#b9f0a5", kid2: "#e0b8ff" };
/** caption chunks: the written text, cut at punctuation or 7 words, timed by how far through the line the recording is */
const CHUNKS = LINES.flatMap((l) => {
  const sents = (l.text.match(/[^.!?]+[.!?]+(?=\s|$)/g) ?? [l.text]).map((s) => s.trim().split(" ")).reduce<string[][]>((a, s) => { const p = a[a.length - 1]; if (p && (p.length < 2 || p.length + s.length <= 3)) p.push(...s); else a.push(s); return a; }, []);
  const parts = sents.flatMap((s) => { const n = Math.ceil(s.length / 8), k = Math.ceil(s.length / n); return Array.from({ length: n }, (_, i) => s.slice(i * k, (i + 1) * k)); });
  const letters = (s: string) => s.replace(/[^a-z]/gi, "").length, total = letters(l.text) || 1; let n = 0;
  const starts = parts.map((p) => { const t = (n / total) * l.sec; n += letters(p.join("")); const w = l.words.reduce((b, x) => (Math.abs(x[1] - t) < Math.abs(b - t) ? x[1] : b), n === letters(p.join("")) ? 0 : 99); return Math.abs(w - t) < 0.45 ? w : t; });
  return parts.map((p, i) => ({ who: l.who, words: p, a: Math.round((l.at + starts[i]) * 30), b: i < parts.length - 1 ? Math.round((l.at + starts[i + 1]) * 30) : Math.round((l.at + l.sec) * 30) + 6 }));
});
const Captions: React.FC<{ f: number }> = ({ f }) => { const c = CHUNKS.find((x) => f >= x.a && f < x.b); if (!c) return null; const k = ease(f, c.a, c.a + 4, 0.92, 1);
  return <div style={{ position: "absolute", left: 0, right: 0, bottom: 44, display: "flex", justifyContent: "center" }}><div style={{ transform: `scale(${k})`, background: "rgba(20,24,40,.82)", borderRadius: 14, padding: "10px 30px 14px", color: CAP[c.who], ...font(54, 700), fontStyle: c.who === "narr" ? "normal" : "italic", lineHeight: 1.2 }}>{c.words.join(" ")}</div></div>; };

export const Gimli: React.FC<{ captions?: boolean }> = ({ captions = true }) => {
  const f = useCurrentFrame(); let i = 0; while (i < SCENES.length - 1 && f >= SCENES[i + 1][0]) i++;
  return <AbsoluteFill style={{ background: C.navy }}><svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}><PaperDefs />{SCENES[i][2](f)}{SCENES.map((s, j) => s[3] && <Tear key={j} f={f} cut={s[0]} i={j} />)}</svg>{captions && <Captions f={f} />}<Audio src={staticFile("gimli/mix.wav")} /></AbsoluteFill>;
};
