// Shared helpers for the style samples: timing, voice, lip-sync, paper look, the airliner drawing.
import React from "react";
import { Audio, Sequence, interpolate, staticFile, Easing } from "remotion";
import voice from "./voice.json";

export const W = 1920, H = 1080, FPS = 30;
export type LineId = keyof typeof voice;
export const line = (id: LineId) => voice[id] as { text: string; sec: number; words: { word: string; start: number; end: number }[]; env: number[] };
/** first frame after the last audible sound (the files end in silence) */
export const speechEnd = (id: LineId) => line(id).env.reduce((m, v, i) => (v > 0.1 ? i + 1 : m), 0);

export const Say: React.FC<{ id: LineId; at: number }> = ({ id, at }) => (
  <Sequence from={at} durationInFrames={Math.ceil(line(id).sec * FPS)} layout="none"><Audio src={staticFile(`styles/${id}.wav`)} /></Sequence>
);

export const ease = (f: number, a: number, b: number, from = 0, to = 1, fn: (t: number) => number = Easing.inOut(Easing.cubic)) =>
  interpolate(f, [a, b], [from, to], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: fn });
export const pop = (f: number, at: number, len = 12) => ease(f, at, at + len, 0, 1, Easing.out(Easing.back(1.8)));
/** hold drawings for 2 frames: the hand-animated, stop-motion feel */
export const onTwos = (f: number) => Math.floor(f / 2) * 2;
export const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

export type Mouth = { open: number; shape: "a" | "e" | "o" | "m" };
/** mouth for a line that started at frame `at`: loudness opens it, the letter being said shapes it */
export const mouthAt = (id: LineId, at: number, f: number): Mouth => {
  const l = line(id), i = f - at, end = speechEnd(id);
  if (i < 0 || i >= end) return { open: 0, shape: "m" };
  const letters = l.text.toLowerCase().replace(/[^a-z]/g, ""), c = letters[Math.floor((i / end) * letters.length)];
  const shape = "ouw".includes(c) ? "o" : "eis".includes(c) ? "e" : "mbp".includes(c) ? "m" : "a";
  return { open: shape === "m" ? 0 : l.env[i] ?? 0, shape };
};

/** paper filters: rough scissor edge, fibre texture, cream cut border, soft shadow. ids: paper, paperBig (backgrounds), paperFlat (no border) */
export const PaperDefs: React.FC = () => {
  const make = (id: string, border: number, sh: number, rough: number) => (
    <filter id={id} x="-15%" y="-15%" width="130%" height="135%" colorInterpolationFilters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves={3} seed={4} result="edge" />
      <feDisplacementMap in="SourceGraphic" in2="edge" scale={rough} xChannelSelector="R" yChannelSelector="G" result="cut" />
      <feTurbulence type="fractalNoise" baseFrequency="0.55 0.35" numOctaves={3} seed={9} result="fibre" />
      <feDiffuseLighting in="fibre" surfaceScale={1.1} diffuseConstant={1.08} lightingColor="#fff" result="lit"><feDistantLight azimuth={235} elevation={62} /></feDiffuseLighting>
      <feBlend in="cut" in2="lit" mode="multiply" result="tex" />
      <feComposite in="tex" in2="cut" operator="in" result="art" />
      <feMorphology in="cut" operator="dilate" radius={border} result="fat" />
      <feFlood floodColor="#fbf3e2" /><feComposite in2="fat" operator="in" result="rim" />
      <feMerge result="piece">{border > 0 && <feMergeNode in="rim" />}<feMergeNode in="art" /></feMerge>
      <feDropShadow in="piece" dx={sh * 0.6} dy={sh} stdDeviation={sh * 0.7} floodColor="#1c1430" floodOpacity={0.38} />
    </filter>
  );
  return <defs>{make("paper", 3, 9, 5)}{make("paperBig", 0, 14, 12)}{make("paperFlat", 0, 4, 3)}</defs>;
};

/** side view of a generic twin-jet, nose to the right, about 840 wide, origin mid-fuselage */
export const JET = {
  body: "M 408 10 C 404 -20 356 -50 292 -52 L -262 -52 C -330 -50 -392 -30 -432 -14 C -442 -8 -436 4 -420 6 C -360 26 -292 52 -220 54 L 296 54 C 358 52 408 36 408 10 Z",
  belly: "M 404 22 C 300 34 -300 30 -402 12 C -350 30 -290 52 -220 54 L 296 54 C 350 52 396 40 404 22 Z",
  fin: "M -268 -46 L -372 -196 L -436 -196 L -398 -28 Z",
  tail: "M -292 -12 L -446 -42 L -474 -38 L -398 8 Z",
  wing: "M 96 20 L -138 148 L -190 148 L -96 22 Z",
  engine: "M -4 62 C 20 50 88 50 106 58 L 106 106 C 88 114 20 114 -4 100 Z",
  cockpit: "M 340 -36 L 378 -16 L 336 -14 L 322 -38 Z",
  windows: Array.from({ length: 22 }, (_, i) => -228 + i * 24),
};
export const Label: React.FC<{ n: number; text: string; dark?: boolean }> = ({ n, text, dark }) => (
  <div style={{ position: "absolute", left: 48, top: 40, padding: "12px 24px", borderRadius: 10, background: dark ? "rgba(255,255,255,.92)" : "rgba(20,18,32,.86)", color: dark ? "#14122a" : "#fff",
    font: "700 34px 'Helvetica Neue', Arial, sans-serif" }}>{n}. {text}</div>
);
