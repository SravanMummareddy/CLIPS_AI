import React from "react";
import { Composition } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/bridge/Bridge";
import { EmuShort, EmuShortCaptions, EMU_FRAMES } from "./videos/emu/Emu";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="BridgeShort" component={BridgeShort} durationInFrames={BRIDGE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="EmuShort" component={EmuShort} durationInFrames={EMU_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="EmuShortCaptions" component={EmuShortCaptions} durationInFrames={EMU_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
