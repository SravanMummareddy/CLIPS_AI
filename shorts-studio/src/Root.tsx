import React from "react";
import { Composition } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/bridge/Bridge";
import { EmuShort, EmuShortCaptions, EMU_FRAMES } from "./videos/emu/Emu";
import { Gimli, GIMLI_FRAMES } from "./videos/gimli/Gimli";
import { StyleReel, REEL_FRAMES } from "./videos/styles/Reel";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="BridgeShort" component={BridgeShort} durationInFrames={BRIDGE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="EmuShort" component={EmuShort} durationInFrames={EMU_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="EmuShortCaptions" component={EmuShortCaptions} durationInFrames={EMU_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Gimli" component={Gimli} durationInFrames={GIMLI_FRAMES} fps={30} width={1920} height={1080} />
    <Composition id="StyleReel" component={StyleReel} durationInFrames={REEL_FRAMES} fps={30} width={1920} height={1080} />
  </>
);
