// All style samples in one 1920x1080 reel, numbered so they are easy to talk about.
import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import { BlueprintGlide, GLIDE_FRAMES, PaperGlide, WhiteboardGlide } from "./Glide";
import { ToonGlide3D } from "./Glide3D";
import { TALK_FRAMES, Talk } from "./Talk";
import { FlightMap, MAP_FRAMES } from "./FlightMap";
import { GRAPH_FRAMES, Graph } from "./Graph";
import { PHYSICS_FRAMES, Physics } from "./Physics";
import { Label } from "./lib";

const list: [string, React.FC, number, boolean?][] = [["Paper cutout", PaperGlide, GLIDE_FRAMES], ["Blueprint", BlueprintGlide, GLIDE_FRAMES, true], ["Whiteboard", WhiteboardGlide, GLIDE_FRAMES], ["3D cartoon", ToonGlide3D, GLIDE_FRAMES],
  ["People talking", Talk, TALK_FRAMES], ["Map", FlightMap, MAP_FRAMES], ["Graph", Graph, GRAPH_FRAMES], ["Physics", Physics, PHYSICS_FRAMES]];
export const CLIPS = list.map(([name, C, len, dark], i) => ({ n: i + 1, name, C, len, dark, at: list.slice(0, i).reduce((s, x) => s + x[2], 0) }));
export const REEL_FRAMES = CLIPS.reduce((s, c) => s + c.len, 0);
export const StyleReel: React.FC = () => <AbsoluteFill>{CLIPS.map(({ n, name, C, len, dark, at }) => <Sequence key={n} from={at} durationInFrames={len}><C /><Label n={n} text={name} dark={dark} /></Sequence>)}</AbsoluteFill>;
