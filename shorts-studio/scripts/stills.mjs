// usage: node scripts/stills.mjs <CompositionId> <outPrefix> <frame,frame,...> [scale]  (bundles once, GPU via ANGLE, jpeg)
import fs from "node:fs";
import os from "node:os";
const TMP = process.env.REMOTION_TMP || os.homedir().replaceAll("\\", "/") + "/remotion-tmp";
fs.mkdirSync(TMP, { recursive: true }); process.env.TEMP = process.env.TMP = process.env.TMPDIR = TMP;
const { bundle } = await import("@remotion/bundler");
const { renderStill, selectComposition } = await import("@remotion/renderer");
const path = await import("node:path");
const [id, prefix, frames, scale = "0.5"] = process.argv.slice(2);
fs.mkdirSync(path.dirname(prefix), { recursive: true });
const winChrome = "C:/Program Files/Google/Chrome/Application/chrome.exe";
// CHROME_PATH overrides; on Windows use installed Chrome; elsewhere null = Remotion's own headless browser
const browserExecutable = process.env.CHROME_PATH || (process.platform === "win32" ? winChrome : null);
const chromiumOptions = { gl: "angle" };
const serveUrl = await bundle({ entryPoint: path.resolve(process.env.ENTRY || "src/index.ts"), publicDir: path.resolve("public") });
const composition = await selectComposition({ serveUrl, id, browserExecutable, chromiumOptions });
const onBrowserLog = (l) => { if (l.type === "error") console.log(`[${l.type}]`, l.text.slice(0, 400)); };
for (const f of frames.split(",").map(Number)) {
  const t0 = Date.now();
  await renderStill({ composition, serveUrl, frame: f, output: `${prefix}${f}.jpg`, imageFormat: "jpeg", jpegQuality: 88, scale: Number(scale),
    browserExecutable, chromiumOptions, timeoutInMilliseconds: 240000, onBrowserLog });
  console.log("still", f, ((Date.now() - t0) / 1000).toFixed(1) + "s");
}
