// Painted textures for the Western Australian wheatbelt: ripe wheat (top + side), dry paddock grass, red-dirt road
// with wheel ruts, dam mud, corrugated iron, tent canvas, gravel path, brass casings. Same storybook rules as paint.ts:
// low-contrast blotches, dense short strokes, seams as dark tints, no photographic noise.
import { ctex } from "./paint";

const TAU = Math.PI * 2;
const U = (r: () => number, a: number, b: number) => a + (b - a) * r();
const wrap2 = (W: number, H: number, x: number, y: number, pad: number, fn: (x: number, y: number) => void) => {
  for (const dx of [0, x < pad ? W : x > W - pad ? -W : 0]) for (const dy of [0, y < pad ? H : y > H - pad ? -H : 0]) fn(x + dx, y + dy);
};
const blotch = (g: CanvasRenderingContext2D, x: number, y: number, rad: number, sq: number, rgb: string, a: number) => {
  const gr = g.createRadialGradient(x, y, 0, x, y, rad);
  gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.save(); g.translate(x, y); g.scale(sq, 1); g.translate(-x, -y);
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill(); g.restore();
};

/** wheat seen from above: golden ears in dense drifts (1024 px = 4 m) */
export const wheatTop = () => ctex("wheatTop", 1024, 1024, (g, r) => {
  const S = 1024;
  g.fillStyle = "#d9ab4c"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 18; i++) wrap2(S, S, U(r, 0, S), U(r, 0, S), 400, (x, y) => blotch(g, x, y, U(r, 140, 330), 1.6, r() > 0.5 ? "246,214,128" : "176,128,52", 0.32));
  g.lineCap = "round";
  for (let i = 0; i < 5200; i++) {
    const x = U(r, 0, S), y = U(r, 0, S), a = U(r, -0.5, 0.5) - 0.6, l = U(r, 8, 15), c = r();
    wrap2(S, S, x, y, 20, (xx, yy) => {
      g.strokeStyle = c < 0.18 ? "rgba(150,104,40,0.55)" : c < 0.55 ? "rgba(244,206,118,0.75)" : "rgba(224,176,84,0.75)";
      g.lineWidth = 4.2; g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx + l * Math.cos(a), yy + l * Math.sin(a)); g.stroke();
    });
  }
});
/** wheat seen from the side: stalks with ears; the top 30 % is a cut-out fringe of ears (1024 x 512 = 2 m x 0.95 m) */
export const wheatSide = () => ctex("wheatSide2", 1024, 512, (g, r) => {
  const W = 1024, H = 512, top = 150;
  const gr = g.createLinearGradient(0, top, 0, H);
  gr.addColorStop(0, "#e2b65a"); gr.addColorStop(0.4, "#d09e46"); gr.addColorStop(1, "#8a6a34");
  g.fillStyle = gr; g.fillRect(0, top + 10, W, H - top - 10);
  g.lineCap = "round";
  for (let i = 0; i < 1100; i++) {
    const x = U(r, 0, W), lean = U(r, -16, 16), y0 = U(r, 0, top + 30), c = r();
    wrap2(W, H, x, 10, 30, (xx) => {
      g.strokeStyle = c < 0.3 ? "rgba(122,88,38,0.85)" : "rgba(214,170,84,1)"; g.lineWidth = 3;
      g.beginPath(); g.moveTo(xx, H); g.quadraticCurveTo(xx + lean * 0.3, (H + y0) * 0.5, xx + lean, y0 + 26); g.stroke();
      g.fillStyle = c < 0.25 ? "#b98a3c" : c < 0.6 ? "#f0c66c" : "#e3b257";
      g.beginPath(); g.ellipse(xx + lean, y0 + 12, 6.5, 19, lean * 0.02, 0, TAU); g.fill();
    });
  }
});
/** dry summer paddock: straw-tan grass with grey-green tufts and bare patches (1024 px = 8 m) */
export const paddock = () => ctex("paddockHD", 1024, 1024, (g, r) => {
  const S = 1024;
  g.fillStyle = "#c8b072"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 20; i++) wrap2(S, S, U(r, 0, S), U(r, 0, S), 380, (x, y) => blotch(g, x, y, U(r, 120, 320), 1.4, ["226,204,140", "164,150,92", "190,132,86"][i % 3], 0.3));
  g.lineWidth = 2.2; g.lineCap = "round";
  for (let i = 0; i < 1800; i++) {
    const x = U(r, 0, S), y = U(r, 0, S), h = U(r, 6, 14), c = r();
    wrap2(S, S, x, y, 20, (xx, yy) => {
      g.strokeStyle = c < 0.3 ? "rgba(128,134,80,0.45)" : c < 0.7 ? "rgba(232,212,150,0.5)" : "rgba(150,118,70,0.4)";
      g.beginPath(); g.moveTo(xx - 3, yy - h); g.lineTo(xx, yy); g.lineTo(xx + 3, yy - h * 0.8); g.stroke();
    });
  }
});
/** red-dirt road along u: two darker wheel ruts, a pale crown, pebbles (1024 x 512 = 8 m along x 4 m across... tiled) */
export const dirtRoad = () => ctex("dirtRoad", 1024, 1024, (g, r) => {
  const S = 1024;
  g.fillStyle = "#c08455"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 16; i++) wrap2(S, S, U(r, 0, S), U(r, 0, S), 360, (x, y) => blotch(g, x, y, U(r, 120, 300), 2.2, r() > 0.5 ? "224,170,120" : "150,92,58", 0.3));
  for (const y of [300, 724]) { // ruts run along u (x)
    const gr = g.createLinearGradient(0, y - 70, 0, y + 70);
    gr.addColorStop(0, "rgba(120,70,44,0)"); gr.addColorStop(0.5, "rgba(120,70,44,0.42)"); gr.addColorStop(1, "rgba(120,70,44,0)");
    g.fillStyle = gr; g.fillRect(0, y - 70, S, 140);
  }
  for (let i = 0; i < 700; i++) {
    const x = U(r, 0, S), y = U(r, 0, S), rad = U(r, 1.5, 4.5);
    g.fillStyle = r() < 0.5 ? "rgba(236,196,150,0.7)" : "rgba(110,64,40,0.55)";
    g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill();
  }
});
export const mud = () => ctex("damMud", 512, 512, (g, r) => {
  g.fillStyle = "#9a6c48"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 14; i++) wrap2(512, 512, U(r, 0, 512), U(r, 0, 512), 160, (x, y) => blotch(g, x, y, U(r, 60, 150), 1.6, r() > 0.5 ? "190,140,98" : "110,74,50", 0.35));
  for (let i = 0; i < 300; i++) { g.fillStyle = "rgba(80,52,36,0.4)"; g.beginPath(); g.arc(U(r, 0, 512), U(r, 0, 512), U(r, 1, 3), 0, TAU); g.fill(); }
});
/** galvanised corrugated iron, ribs along v (512 px = 2 m) */
export const corrugated = (key = "corr", base = "#aab0b5") => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 16) {
    const gr = g.createLinearGradient(x, 0, x + 16, 0);
    gr.addColorStop(0, "rgba(255,255,255,0.22)"); gr.addColorStop(0.5, "rgba(60,64,72,0.16)"); gr.addColorStop(1, "rgba(255,255,255,0.22)");
    g.fillStyle = gr; g.fillRect(x, 0, 16, 512);
  }
  for (let i = 0; i < 10; i++) blotch(g, U(r, 0, 512), U(r, 0, 512), U(r, 40, 120), 1, "150,100,60", 0.12); // rust bloom
});
export const canvasTex = () => ctex("tentCanvas", 512, 512, (g, r) => {
  g.fillStyle = "#b9a678"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 10; i++) blotch(g, U(r, 0, 512), U(r, 0, 512), U(r, 60, 150), 1.3, r() > 0.5 ? "220,206,160" : "130,112,70", 0.25);
  g.strokeStyle = "rgba(110,94,60,0.35)"; g.lineWidth = 3;
  for (let x = 0; x < 512; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
});
export const gravel = () => ctex("gravelPath", 512, 512, (g, r) => {
  g.fillStyle = "#ddcfb2"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? "rgba(170,150,120,0.6)" : "rgba(250,244,230,0.7)"; g.beginPath(); g.arc(U(r, 0, 512), U(r, 0, 512), U(r, 1.5, 4), 0, TAU); g.fill(); }
});
/** a heap of brass cartridge cases seen at grazing angles: gold base, short bright and dark dashes */
export const brass = () => ctex("brassHeap", 512, 512, (g, r) => {
  g.fillStyle = "#c9953a"; g.fillRect(0, 0, 512, 512);
  g.lineCap = "round";
  for (let i = 0; i < 1400; i++) {
    const x = U(r, 0, 512), y = U(r, 0, 512), a = U(r, 0, TAU), l = U(r, 8, 14);
    g.strokeStyle = r() < 0.35 ? "rgba(255,226,140,0.9)" : r() < 0.6 ? "rgba(120,80,30,0.7)" : "rgba(230,180,80,0.9)";
    g.lineWidth = 5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l * Math.cos(a), y + l * Math.sin(a)); g.stroke();
  }
});
/** Australia's 1932 flag (Blue Ensign): navy field, a simplified Union canton, Commonwealth Star, Southern Cross */
export const ensign = () => ctex("ensign", 512, 256, (g) => {
  g.fillStyle = "#1f3a8a"; g.fillRect(0, 0, 512, 256);
  g.save(); g.beginPath(); g.rect(0, 0, 256, 128); g.clip();
  g.strokeStyle = "#ffffff"; g.lineWidth = 26; g.beginPath(); g.moveTo(0, 0); g.lineTo(256, 128); g.moveTo(256, 0); g.lineTo(0, 128); g.stroke();
  g.strokeStyle = "#c8102e"; g.lineWidth = 9; g.beginPath(); g.moveTo(0, 0); g.lineTo(256, 128); g.moveTo(256, 0); g.lineTo(0, 128); g.stroke();
  g.fillStyle = "#ffffff"; g.fillRect(104, 0, 48, 128); g.fillRect(0, 42, 256, 44);
  g.fillStyle = "#c8102e"; g.fillRect(114, 0, 28, 128); g.fillRect(0, 51, 256, 26);
  g.restore();
  const star = (cx: number, cy: number, R: number, n = 7) => {
    g.fillStyle = "#ffffff"; g.beginPath();
    for (let k = 0; k < 2 * n; k++) { const a = (k * Math.PI) / n - Math.PI / 2, rr = k % 2 ? R * 0.45 : R; g.lineTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a)); }
    g.closePath(); g.fill();
  };
  star(128, 192, 36);
  star(384, 210, 16); star(320, 120, 15); star(384, 50, 15); star(440, 104, 15); star(410, 140, 8, 5);
});
