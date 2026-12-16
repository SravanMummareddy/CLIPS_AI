// The Emu War world as one three.js scene: sky + sun + clouds (as the bridge short), the wheatbelt (wheat fields as
// low painted blocks, dry paddock, red-dirt road, wire fences, gum trees), the farmyard (homestead with a verandah,
// windmill, tank, shed), the dam, the army camp, the brass heap, a city park and Parliament House far away, plus the
// army truck and the Lewis guns. update(id, f, camera) poses everything for shot `id` at frame f.
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit, Ray, kitClone, prop, house, setSight, inTheWay, quad, tri } from "./build";
import { beam, waterNear, waterFar, cloudHD, grassHD, facadeHD, ctex } from "./paint";
import { wheatTop, wheatSide, paddock, dirtRoad, mud, corrugated, canvasTex, gravel, brass, ensign } from "./emupaint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, LFB, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import {
  FPS, SHOTS, camAt, FOREGROUND, ShotDef, V3, truckPose, HOUSE_AT, MILL_AT, TANK_AT, CAMP, DAM, DAM_R, AMBUSH, HOOK_GUN, DAY1_GUN,
  CASINGS, PARK, PARL, smooth,
} from "./story";

export const loadKit = () => Promise.resolve({} as Kit); // cartoon vegetation is built in code; no external models needed

const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("sunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});

const sightLines = (): Ray[] => {
  const out: Ray[] = [];
  for (const s of SHOTS) for (let f = s.a - 8; f < s.b + 8; f += 2) {
    const c = camAt(s.id, Math.max(0, f)), o = V(...c.pos), look = V(...c.look);
    const fw = look.clone().sub(o), len = fw.length();
    fw.normalize();
    const rt = fw.clone().cross(V(0, 1, 0)).normalize(), up = rt.clone().cross(fw);
    const ty = Math.tan((c.fov * Math.PI) / 360), tx = ty * (9 / 16);
    for (const [sx, sy] of [[0, 0], [-0.6, 0], [0.6, 0], [0, 0.6], [0, -0.4]])
      out.push({ o, d: fw.clone().addScaledVector(rt, sx * tx).addScaledVector(up, sy * ty), len, core: sx === 0 && sy === 0 });
  }
  return out;
};

/** horizontal quad facing up at height y over x0..x1, z0..z1, texture repeated every `tile` metres */
const flat = (x0: number, x1: number, z0: number, z1: number, y: number, tile: number) =>
  quad(V(x0, y, z1), V(x1, y, z1), V(x1, y, z0), V(x0, y, z0), (x1 - x0) / tile, (z1 - z0) / tile);
const beamBetween = (a: THREE.Vector3, b: THREE.Vector3, th: number) => {
  const g = new THREE.BoxGeometry(th, a.distanceTo(b), th);
  return g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()), V(1, 1, 1)));
};
const cyl = (r: number, h: number, seg = 16) => new THREE.CylinderGeometry(r, r, h, seg);
const at = (x: number, y: number, z: number, ry = 0, rx = 0, rz = 0) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1));

// ---------------- materials ----------------
type Mats = Record<string, THREE.Material>;
const mats = (): Mats => ({
  paddock: lam("paddockM", () => ({ map: paddock() })),
  wheatTop: lam("wheatTopM", () => ({ map: wheatTop() })),
  wheatSide: lam("wheatSideM2", () => ({ map: wheatSide(), alphaTest: 0.5, side: THREE.DoubleSide })),
  road: lam("roadM", () => ({ map: dirtRoad() })),
  mud: lam("mudM", () => ({ map: mud() })),
  wood: lam("wood", () => ({ map: beam() })),
  wire: twoTone(new THREE.MeshLambertMaterial({ color: "#8b8f96" })),
  corr: lam("corrM", () => ({ map: corrugated() })),
  corrRed: lam("corrRedM", () => ({ map: corrugated("corrRed", "#b5523c") })),
  steel: twoTone(new THREE.MeshPhongMaterial({ color: "#8d949c", specular: "#b0b0b0", shininess: 40 }), 0.2),
  gun: twoTone(new THREE.MeshPhongMaterial({ color: "#3a3d44", specular: "#8a8a8a", shininess: 50 }), 0.15),
  stock: lam("stockM", () => ({ color: "#7a4b2a" })),
  olive: lam("oliveM", () => ({ color: "#6f6c3f" })),
  tyre: lam("tyreM", () => ({ color: "#2a2a2f" })),
  hub: lam("hubM", () => ({ color: "#5f5c36" })),
  canvas: lam("canvasM", () => ({ map: canvasTex(), side: THREE.DoubleSide })),
  lawn: lam("grassHD", () => ({ map: grassHD() })),
  gravel: lam("gravelM", () => ({ map: gravel() })),
  white: lam("parlWhite", () => ({ color: "#efe9dc" })),
  parl: lam("parlFront", () => ({ map: facadeHD("parl", 70, 9, { wall: "#efe9dc", shutter: "#6f7f8f" }) })),
  brass: lam("brassM", () => ({ map: brass() })),
  bench: lam("benchM", () => ({ color: "#3f6b4a" })),
  flag: lam("flagM", () => ({ map: ensign(), side: THREE.DoubleSide })),
});

/** Lewis gun on a tripod (or a post of `post` metres), barrel along local +x, base on y = 0 */
const lewisGun = (b: Batch, M: Mats, m: THREE.Matrix4, post = 0) => {
  const add = (g: THREE.BufferGeometry, mat: THREE.Material, l: THREE.Matrix4) => b.add(g, mat, m.clone().multiply(l));
  const H = post || 0.8;
  if (post) add(cyl(0.05, post, 10), M.gun, at(0, post / 2, 0));
  else for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2 + 0.5; add(beamBetween(V(0, H, 0), V(0.55 * Math.cos(a), 0, 0.55 * Math.sin(a)), 0.045), M.gun, new THREE.Matrix4()); }
  add(boxGeo(V(-0.26, H, -0.065), V(0.2, H + 0.15, 0.065)), M.gun, new THREE.Matrix4());
  const shroud = cyl(0.068, 0.78, 14); shroud.rotateZ(Math.PI / 2);
  add(shroud, M.gun, at(0.59, H + 0.08, 0));
  const muzzle = new THREE.CylinderGeometry(0.03, 0.05, 0.16, 10); muzzle.rotateZ(-Math.PI / 2);
  add(muzzle, M.gun, at(1.05, H + 0.08, 0));
  add(cyl(0.17, 0.055, 20), M.gun, at(-0.02, H + 0.19, 0));
  add(cyl(0.04, 0.07, 8), M.steel, at(-0.02, H + 0.23, 0));
  add(boxGeo(V(-0.66, H - 0.05, -0.04), V(-0.26, H + 0.09, 0.04)), M.stock, new THREE.Matrix4());
};

/** the army truck: 1930s flatbed, cab with open sides, two Lewis guns on posts, a stack of ammunition boxes */
class Truck {
  g = new THREE.Group(); wheels: THREE.Mesh[] = []; crates: THREE.Mesh[] = []; guns: THREE.Group[] = [];
  constructor(M: Mats) {
    const b = new Batch();
    b.add(boxGeo(V(-3, 0.55, -0.8), V(2.9, 0.75, 0.8)), M.tyre);
    b.add(boxGeo(V(1.9, 0.75, -0.62), V(3.0, 1.55, 0.62)), M.olive);
    b.add(boxGeo(V(2.98, 0.78, -0.58), V(3.06, 1.52, 0.58)), M.tyre);
    for (const s of [-1, 1]) {
      b.add(boxGeo(V(1.7, 0.98, s > 0 ? 0.62 : -1.06), V(2.95, 1.08, s > 0 ? 1.06 : -0.62)), M.olive);
      b.add(boxGeo(V(-2.3, 1.0, s > 0 ? 1.1 : -1.3), V(-1.1, 1.1, s > 0 ? 1.3 : -1.1)), M.olive);
      b.add(boxGeo(V(0.65, 0.75, s > 0 ? 0.92 : -1.0), V(1.88, 1.45, s > 0 ? 1.0 : -0.92)), M.olive);
      b.add(boxGeo(V(1.86, 1.45, s > 0 ? 0.9 : -0.98), V(1.94, 2.38, s > 0 ? 0.98 : -0.9)), M.olive);
      b.add(boxGeo(V(-3.0, 1.15, s > 0 ? 1.04 : -1.12), V(0.5, 1.6, s > 0 ? 1.12 : -1.04)), M.wood);
    }
    b.add(boxGeo(V(0.55, 0.75, -1.0), V(0.66, 2.38, 1.0)), M.olive);
    b.add(boxGeo(V(0.5, 2.32, -1.04), V(2.02, 2.42, 1.04)), M.olive);
    b.add(boxGeo(V(1.86, 2.2, -0.98), V(1.94, 2.38, 0.98)), M.olive);
    b.add(boxGeo(V(-3.0, 0.95, -1.12), V(0.5, 1.15, 1.12)), M.wood);
    b.add(boxGeo(V(-3.05, 1.15, -1.12), V(-2.97, 1.6, 1.12)), M.wood);
    b.add(boxGeo(V(0.95, 0.75, -0.8), V(1.4, 1.2, 0.8)), M.tyre);
    // two guns on posts over the cab roof
    for (const z of [-0.5, 0.5]) {
      const gb = new Batch(), grp = new THREE.Group();
      lewisGun(gb, M, new THREE.Matrix4(), 1.05);
      gb.build(grp);
      grp.position.set(-0.3, 1.15, z);
      this.guns.push(grp); this.g.add(grp);
    }
    b.build(this.g);
    const wg = cyl(0.48, 0.3, 20); wg.rotateX(Math.PI / 2);
    const hubG = cyl(0.2, 0.32, 10); hubG.rotateX(Math.PI / 2);
    const spoke = boxGeo(V(-0.42, -0.04, -0.17), V(0.42, 0.04, 0.17));
    for (const [x, z] of [[2.2, 0.9], [2.2, -0.9], [-1.7, 0.92], [-1.7, -0.92]]) {
      const w = new THREE.Mesh(wg, M.tyre); w.position.set(x, 0.48, z);
      w.add(new THREE.Mesh(hubG, M.hub)); w.add(new THREE.Mesh(spoke, M.hub));
      w.castShadow = true; this.wheels.push(w); this.g.add(w);
    }
    for (let k = 0; k < 8; k++) {
      const c = new THREE.Mesh(boxGeo(V(-0.32, 0, -0.22), V(0.32, 0.28, 0.22)), M.wood);
      c.castShadow = true; c.receiveShadow = true; this.crates.push(c); this.g.add(c);
    }
    this.g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; } });
  }
  pose(id: number, t: number) {
    const p = truckPose(id, t);
    this.g.visible = p.vis;
    if (!p.vis) return;
    this.g.position.set(p.x, p.y, p.z);
    this.g.rotation.set(p.roll, p.yaw, p.pitch, "YXZ");
    for (const w of this.wheels) w.rotation.z = -p.dist / 0.48;
    // the ammunition tower: wobbles harder the higher it goes ("ten thousand bullets")
    const wob = id === 11 ? 0.03 + 0.05 * smooth((t - 21.2) / 0.5) : 0.01;
    this.crates.forEach((c, k) => {
      const a = wob * (k / 7) * Math.sin(t * 7 + k * 0.4);
      c.position.set(-2.45 + a * k * 0.3, 1.15 + k * 0.29, 0.35);
      c.rotation.set(a, 0.1 * Math.sin(k * 2.1), a * 0.7);
    });
    const swing = id === 17 ? 0.35 * Math.sin(t * 7.3) : 0;
    this.guns.forEach((gn, i) => { gn.rotation.y = swing * (i ? 1 : -0.8); gn.rotation.z = id === 17 ? 0.15 * Math.sin(t * 9 + i) : 0; });
  }
}

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private WU: Record<string, THREE.IUniform>;
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private fgs: { o: THREE.Object3D; a: number; b: number }[] = [];
  private fan = new THREE.Group();
  private flags: THREE.Mesh[] = [];
  private truck: Truck;
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(kit: Kit) {
    const R = this.root, M = mats();
    // ---- sky + light (as the bridge short) ----
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, depthTest: true, transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)) };
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 130 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 110 + (i % 4) * 36, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }
    setSight(sightLines());

    // ---- ground ----
    const b = new Batch();
    b.add(flat(-4200, 4200, -4200, 4200, 0, 8), M.paddock);
    b.add(flat(-420, 420, -3, 3, 0.012, 6), M.road);
    this.wheat(b, M);
    this.fences(b, M);
    this.farmyard(b, M, kit);
    this.trees(b, kit);
    // ---- dam: a dug pond with a ring of mud ----
    const ring = new THREE.RingGeometry(DAM_R - 0.6, DAM_R + 3.2, 48, 1); ring.rotateX(-Math.PI / 2);
    b.add(ring, M.mud, at(DAM[0], 0.016, DAM[2]));
    for (let k = 0; k < 9; k++) { const a = k * 0.7 + 0.3; prop(b, kit, "plant_bush", DAM[0] + (DAM_R + 3.6) * Math.cos(a), 0, DAM[2] + (DAM_R + 3.6) * Math.sin(a), 0.9 + 0.4 * ((k * 7) % 3) / 2, a); }
    // ---- army camp: tents, a flag, ammunition boxes ----
    for (const [x, z, yaw] of [[-113, -18, 0.2], [-121, -21, 0.05], [-129, -19.5, -0.15]] as const) this.tent(b, M, x, z, yaw);
    this.flagpole(b, M, CAMP[0] + 3.5, CAMP[2] - 4.5, 6.5);
    for (let k = 0; k < 6; k++) b.add(boxGeo(V(-0.32, 0, -0.22), V(0.32, 0.28, 0.22)), M.wood, at(CAMP[0] - 4 + (k % 3) * 0.66, Math.floor(k / 3) * 0.28, CAMP[2] - 6.5, 0.1));
    // ---- the guns ----
    lewisGun(b, M, at(HOOK_GUN[0], 0, HOOK_GUN[2], Math.PI / 2));
    lewisGun(b, M, at(DAY1_GUN[0], 0, DAY1_GUN[2], Math.PI / 2));
    lewisGun(b, M, at(AMBUSH[0], 0, AMBUSH[2], Math.PI / 2));
    // ---- the brass heap and the Major's box ----
    b.add(boxGeo(V(-0.34, 0, -0.24), V(0.34, 0.42, 0.24)), M.wood, at(CASINGS[0], 0, CASINGS[2] - 0.05, 0.15));
    const heap = new THREE.ConeGeometry(1.25, 0.42, 28, 1); b.add(heap, M.brass, at(CASINGS[0] + 0.9, 0.2, CASINGS[2] - 0.9));
    const heap2 = new THREE.ConeGeometry(0.8, 0.3, 24, 1); b.add(heap2, M.brass, at(CASINGS[0] - 1.1, 0.14, CASINGS[2] - 0.5));
    b.build(R);
    const cas = new THREE.InstancedMesh(cyl(0.016, 0.075, 6).rotateZ(Math.PI / 2), M.brass, 360);
    for (let i = 0; i < 360; i++) {
      const a = (i * 2.399) % (Math.PI * 2), r = 0.3 + 2.6 * Math.sqrt(((i * 0.618) % 1));
      cas.setMatrixAt(i, at(CASINGS[0] + r * Math.cos(a), 0.016, CASINGS[2] - 0.4 + r * Math.sin(a) * 0.8, i * 1.7));
    }
    cas.receiveShadow = true; R.add(cas);
    // ---- the park and Parliament ----
    this.park(M, kit);
    this.parliament(M);

    // ---- dam water (river shader of the bridge short, on a disc) ----
    const wNear = waterNear(), wFar = waterFar();
    for (const t of [wNear, wFar]) { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 16; t.needsUpdate = true; }
    this.WU = {
      wNearC: { value: new THREE.Color() }, wMidC: { value: new THREE.Color() }, wFarC: { value: new THREE.Color() },
      wCrest: { value: new THREE.Color() }, wTrough: { value: new THREE.Color() }, wGlint: { value: new THREE.Color() },
      wShade: { value: new THREE.Vector3(0.5, 0.56, 0.72) }, wNearTex: { value: wNear }, wFarTex: { value: wFar }, wTime: { value: 0 },
    };
    const waterM = new THREE.MeshLambertMaterial({ color: 0xffffff });
    waterM.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.WU);
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;")
        .replace("#include <project_vertex>", "#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", WATER_DECL).replace("#include <map_fragment>", WATER_COL)
        .replace("#include <lights_fragment_begin>", "float sunVis = 1.0;\n" + LFB)
        .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n  reflectedLight.directDiffuse = diffuseColor.rgb * mix(wShade, vec3(1.0), sunVis);\n  reflectedLight.indirectDiffuse = vec3(0.0);");
    };
    waterM.customProgramCacheKey = () => "dam1";
    const disc = new THREE.CircleGeometry(DAM_R, 64); disc.rotateX(-Math.PI / 2);
    const wm = new THREE.Mesh(disc, waterM); wm.position.set(DAM[0], 0.02, DAM[2]); wm.receiveShadow = true; R.add(wm);

    // ---- moving things ----
    this.truck = new Truck(M); R.add(this.truck.g);
    for (const fg of FOREGROUND) {
      const o = kitClone(kit, fg.kit, fg.s ?? 1);
      if (!o) continue;
      o.position.set(...fg.pos); o.rotation.y = fg.yaw ?? 0; o.visible = false;
      this.fgs.push({ o, a: fg.a, b: fg.b }); R.add(o);
    }
  }

  // wheat as 8 m blocks 0.7 m high (a block standing in a shot's centre line is left out: trampled patch)
  private wheat(b: Batch, M: Mats) {
    const rects: [number, number, number, number][] = [
      [-220, -48, 6, 200], [-48, 0, 48, 200], [0, 220, 6, 200],
      [-220, -140, -200, -6], [-140, -100, -200, -30], [-100, 30, -200, -6],
    ];
    const H = 0.7, C = 8, HS = 0.95; // block top 0.7 m, the ear fringe on its faces reaches 0.95 m
    for (const [x0, x1, z0, z1] of rects) {
      b.add(flat(x0, x1, z0, z1, 0.008, 4), M.wheatTop);
      const nx = Math.ceil((x1 - x0) / C - 1e-6), nz = Math.ceil((z1 - z0) / C - 1e-6);
      const cx = (i: number) => [x0 + i * C, Math.min(x1, x0 + (i + 1) * C)], cz = (j: number) => [z0 + j * C, Math.min(z1, z0 + (j + 1) * C)];
      const on: boolean[][] = [];
      for (let i = 0; i < nx; i++) { on.push([]); for (let j = 0; j < nz; j++) { const [xa, xb] = cx(i), [za, zb] = cz(j); on[i].push(!inTheWay(xa, xb, 0, H, za, zb, true)); } }
      const has = (i: number, j: number) => i >= 0 && j >= 0 && i < nx && j < nz && on[i][j];
      const w2 = (a2: number, c2: number) => Math.abs(c2 - a2) / 2;
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        if (!on[i][j]) continue;
        const [xa, xb] = cx(i), [za, zb] = cz(j);
        b.add(flat(xa, xb, za, zb, H, 4), M.wheatTop);
        // crop faces (with the ear fringe) only where the field ends or a patch is trampled
        if (!has(i, j + 1)) b.add(quad(V(xa, 0, zb), V(xb, 0, zb), V(xb, HS, zb), V(xa, HS, zb), w2(xa, xb), 1), M.wheatSide);
        if (!has(i, j - 1)) b.add(quad(V(xb, 0, za), V(xa, 0, za), V(xa, HS, za), V(xb, HS, za), w2(xa, xb), 1), M.wheatSide);
        if (!has(i - 1, j)) b.add(quad(V(xa, 0, za), V(xa, 0, zb), V(xa, HS, zb), V(xa, HS, za), w2(za, zb), 1), M.wheatSide);
        if (!has(i + 1, j)) b.add(quad(V(xb, 0, zb), V(xb, 0, za), V(xb, HS, za), V(xb, HS, zb), w2(za, zb), 1), M.wheatSide);
      }
    }
  }
  private fences(b: Batch, M: Mats) {
    for (const z of [-4.5, 4.5]) {
      const gate = (x: number) => z > 0 && x > -15 && x < -9;
      for (let x = -240; x <= 240; x += 3) if (!gate(x)) b.add(boxGeo(V(x - 0.05, 0, z - 0.05), V(x + 0.05, 1.1, z + 0.05)), M.wood);
      for (const y of [0.45, 0.72, 1.0]) for (const [a, c] of z > 0 ? [[-240, -15], [-9, 240]] : [[-240, 240]])
        b.add(boxGeo(V(a, y - 0.012, z - 0.012), V(c, y + 0.012, z + 0.012)), M.wire);
    }
  }
  private farmyard(b: Batch, M: Mats, kit: Kit) {
    house(b, HOUSE_AT[0], HOUSE_AT[2], Math.PI, 12, 9, 3.6, 0, 0);
    // verandah across the front: corrugated roof on posts
    const fz = HOUSE_AT[2] - 4.5;
    b.add(boxGeo(V(HOUSE_AT[0] - 6.4, 2.75, fz - 2.4), V(HOUSE_AT[0] + 6.4, 2.85, fz)), M.corrRed);
    for (let x = -6; x <= 6; x += 2.4) b.add(boxGeo(V(HOUSE_AT[0] + x - 0.07, 0, fz - 2.35), V(HOUSE_AT[0] + x + 0.07, 2.76, fz - 2.21)), M.wood);
    b.add(boxGeo(V(HOUSE_AT[0] - 6.4, 0, fz - 2.4), V(HOUSE_AT[0] + 6.4, 0.18, fz)), M.wood);
    // windmill: tapering steel lattice, platform, tail vane; the fan turns (update)
    const [mx, , mz] = MILL_AT, top = 9;
    const legs = [[-1.3, -1.3], [1.3, -1.3], [1.3, 1.3], [-1.3, 1.3]];
    legs.forEach(([x, z], k) => {
      b.add(beamBetween(V(mx + x, 0, mz + z), V(mx + x * 0.18, top, mz + z * 0.18), 0.09), M.steel);
      const [x2, z2] = legs[(k + 1) % 4];
      for (const h of [2.5, 5, 7.5]) { const s = 1 - (h / top) * 0.82; b.add(beamBetween(V(mx + x * s, h, mz + z * s), V(mx + x2 * s, h, mz + z2 * s), 0.05), M.steel); }
      b.add(beamBetween(V(mx + x, 0.1, mz + z), V(mx + x2 * 0.6, 4.5, mz + z2 * 0.6), 0.04), M.steel);
    });
    b.add(boxGeo(V(mx - 0.5, top, mz - 0.5), V(mx + 0.5, top + 0.12, mz + 0.5)), M.wood);
    b.add(boxGeo(V(mx - 0.08, top + 0.1, mz - 0.08), V(mx + 0.08, top + 0.55, mz + 2.2)), M.steel);
    b.add(quad(V(mx, top + 0.1, mz + 1.6), V(mx, top + 0.1, mz + 2.8), V(mx, top + 1.1, mz + 2.8), V(mx, top + 0.7, mz + 1.6)), lam("vane", () => ({ color: "#c9cdd2", side: THREE.DoubleSide })));
    for (let k = 0; k < 14; k++) {
      const blade = new THREE.Mesh(boxGeo(V(-0.11, 0.35, -0.015), V(0.11, 1.7, 0.015)), M.steel);
      blade.rotation.set(0.35, 0, (k / 14) * Math.PI * 2, "ZXY"); this.fan.add(blade);
    }
    const hubM = new THREE.Mesh(cyl(0.22, 0.25, 12).rotateX(Math.PI / 2), M.steel); this.fan.add(hubM);
    this.fan.position.set(mx, top + 0.45, mz - 0.4);
    this.fan.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    this.root.add(this.fan);
    // corrugated tank on a stand, and a tin shed
    const [tx, , tz] = TANK_AT;
    for (const [x, z] of [[-1.1, -1.1], [1.1, -1.1], [1.1, 1.1], [-1.1, 1.1]]) b.add(boxGeo(V(tx + x - 0.08, 0, tz + z - 0.08), V(tx + x + 0.08, 1.6, tz + z + 0.08)), M.wood);
    b.add(boxGeo(V(tx - 1.6, 1.6, tz - 1.6), V(tx + 1.6, 1.75, tz + 1.6)), M.wood);
    b.add(new THREE.CylinderGeometry(1.55, 1.55, 2.4, 28, 1, true), M.corr, at(tx, 2.95, tz));
    b.add(new THREE.ConeGeometry(1.62, 0.5, 28, 1), M.corr, at(tx, 4.4, tz));
    b.add(boxGeo(V(-42, 0, 10), V(-34, 3.4, 20), 2), M.corr);
    b.add(quad(V(-42.3, 3.4, 9.7), V(-33.7, 3.4, 9.7), V(-33.7, 4.6, 15), V(-42.3, 4.6, 15), 4, 2), M.corrRed);
    b.add(quad(V(-33.7, 3.4, 20.3), V(-42.3, 3.4, 20.3), V(-42.3, 4.6, 15), V(-33.7, 4.6, 15), 4, 2), M.corrRed);
    b.add(tri(V(-42, 3.4, 10), V(-42, 3.4, 20), V(-42, 4.6, 15)), M.corr);
    b.add(tri(V(-34, 3.4, 20), V(-34, 3.4, 10), V(-34, 4.6, 15)), M.corr);
    for (let k = 0; k < 3; k++) b.add(boxGeo(V(-0.32, 0, -0.22), V(0.32, 0.28, 0.22)), M.wood, at(-31 + k * 0.7, 0, 12.5, 0.1 * k));
  }
  private trees(b: Batch, kit: Kit) {
    let s = 7;
    const r = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    const kinds = ["tree-high-round", "tree", "tree_oak", "tree_fat"];
    // gums around the homestead and along the road, far tree lines at the field edges
    for (const [x, z] of [[-36, 34], [-30, 40], [-20, 42], [-44, 24], [-4, 40], [-46, 8], [2, 30]]) prop(b, kit, kinds[Math.floor(r() * 4)], x, 0, z, 9 + 5 * r(), r() * 6);
    for (let x = -230; x < 230; x += 26 + 30 * r()) {
      if (Math.abs(x) < 5) continue;
      prop(b, kit, kinds[Math.floor(r() * 4)], x, 0, (r() < 0.5 ? -1 : 1) * (6.2 + 1.5 * r()), 8 + 6 * r(), r() * 6);
    }
    for (let k = 0; k < 90; k++) {
      const a = r() * Math.PI * 2, d = 205 + 60 * r();
      prop(b, kit, kinds[Math.floor(r() * 4)], d * Math.cos(a), 0, d * Math.sin(a), 10 + 8 * r(), r() * 6);
    }
    for (let k = 0; k < 16; k++) prop(b, kit, kinds[k % 4], 34 + 180 * r(), 0, -170 - 20 * r(), 9 + 6 * r(), r() * 6);
  }
  private tent(b: Batch, M: Mats, x: number, z: number, yaw: number) {
    const m = at(x, 0, z, yaw), L = 2.2, W = 1.6, H = 2.0;
    const g = (a: THREE.BufferGeometry) => b.add(a, M.canvas, m);
    g(quad(V(-L, 0, W), V(L, 0, W), V(L, H, 0), V(-L, H, 0), 2, 1));
    g(quad(V(L, 0, -W), V(-L, 0, -W), V(-L, H, 0), V(L, H, 0), 2, 1));
    g(tri(V(-L, 0, -W), V(-L, 0, W), V(-L, H, 0)));
    g(tri(V(L, 0, W), V(L, 0, -W), V(L, H, 0)));
  }
  private flagpole(b: Batch, M: Mats, x: number, z: number, h: number, w = 1.8) {
    b.add(cyl(0.05, h, 8), M.steel, at(x, h / 2, z));
    const f = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 2, 12, 1), M.flag);
    f.position.set(x, h - w / 4 - 0.1, z); f.castShadow = true; f.frustumCulled = false;
    this.flags.push(f); this.root.add(f);
  }
  private park(M: Mats, kit: Kit) {
    const b = new Batch(), [px, , pz] = PARK;
    b.add(flat(px - 90, px + 90, pz - 60, pz + 60, 0.01, 8), M.lawn);
    b.add(flat(px - 60, px + 60, pz - 1.6, pz + 2.6, 0.02, 4), M.gravel);
    for (const x of [px - 3.5, px + 9]) {
      b.add(boxGeo(V(x - 0.9, 0.42, pz + 3.3), V(x + 0.9, 0.5, pz + 3.75)), M.bench);
      b.add(boxGeo(V(x - 0.9, 0.5, pz + 3.7), V(x + 0.9, 0.95, pz + 3.78)), M.bench);
      for (const s of [-0.8, 0.8]) b.add(boxGeo(V(x + s - 0.04, 0, pz + 3.35), V(x + s + 0.04, 0.45, pz + 3.7)), M.gun);
    }
    for (const x of [px - 7, px + 14]) { b.add(cyl(0.06, 3.2, 8), M.gun, at(x, 1.6, pz + 3.0)); b.add(new THREE.SphereGeometry(0.22, 12, 8), lam("lamp", () => ({ color: "#f7efd0" })), at(x, 3.3, pz + 3.0)); }
    for (const [x, z, k] of [[-12, 9, 0], [-3, 12, 2], [7, 10, 1], [17, 13, 0], [26, 9, 3], [-20, 14, 2], [38, 15, 1], [-6, -14, 0], [12, -16, 2]] as const)
      prop(b, kit, ["tree_oak", "tree_fat", "tree_detailed", "tree-high-round"][k], px + x, 0, pz + z, 7 + (k % 2) * 2.5, x);
    for (const [x, z] of [[1, 6], [10, 6.5], [-8, 6.2], [20, 6]]) prop(b, kit, "plant_bushDetailed", px + x, 0, pz + z, 1.1, x);
    let x = px - 40;
    let i = 0;
    while (x < px + 60) { const w = [8, 9, 7][i % 3]; house(b, x + w / 2, pz + 28, Math.PI, w, 8, [8.4, 9.8, 7][i % 3], (i * 3) % 8, 0); x += w + 0.4; i++; }
    b.build(this.root);
  }
  private parliament(M: Mats) {
    const b = new Batch(), [qx, , qz] = PARL;
    b.add(flat(qx - 120, qx + 120, qz - 60, qz + 19, 0.01, 8), M.lawn);
    b.add(flat(qx - 5, qx + 5, qz - 60, qz + 17, 0.02, 4), M.gravel);
    // long white two-storey front (z = 20, facing -z), side wings forward, a raised centre with columns
    b.add(quad(V(qx + 35, 0, qz + 20), V(qx - 35, 0, qz + 20), V(qx - 35, 9, qz + 20), V(qx + 35, 9, qz + 20)), M.parl);
    b.add(boxGeo(V(qx - 35, 0, qz + 20.01), V(qx + 35, 9, qz + 34)), M.white);
    b.add(boxGeo(V(qx - 36, 9, qz + 19.5), V(qx + 36, 9.6, qz + 34.5)), M.white);
    for (const s of [-1, 1]) {
      b.add(boxGeo(V(qx + s * 35 - (s > 0 ? 9 : 0), 0, qz + 12), V(qx + s * 35 + (s > 0 ? 0 : 9), 9, qz + 20)), M.white);
      b.add(boxGeo(V(qx + s * 35 - (s > 0 ? 9.4 : -0.4), 9, qz + 11.6), V(qx + s * 35 + (s > 0 ? 0.4 : 9.4), 9.6, qz + 20)), M.white);
    }
    b.add(boxGeo(V(qx - 10, 0, qz + 17.5), V(qx + 10, 11.5, qz + 22)), M.white);
    b.add(boxGeo(V(qx - 10.4, 11.5, qz + 17.1), V(qx + 10.4, 12.3, qz + 22.4)), M.white);
    for (let k = 0; k < 8; k++) b.add(cyl(0.38, 8.6, 14), M.white, at(qx - 7 + k * 2, 4.3 + 0.6, qz + 16.2));
    b.add(boxGeo(V(qx - 8, 9.2, qz + 15.5), V(qx + 8, 10.0, qz + 17.6)), M.white);
    for (let k = 0; k < 4; k++) b.add(boxGeo(V(qx - 9 + k * 0.2, 0, qz + 14.5 - k * 0.45), V(qx + 9 - k * 0.2, 0.6 - k * 0.15, qz + 17.5)), M.white);
    for (let x = -30; x <= 30; x += 8) if (Math.abs(x) > 12) b.add(boxGeo(V(qx + x - 1.6, 0, qz + 19.4), V(qx + x + 1.6, 0.9, qz + 20)), lam("hedgeP", () => ({ color: "#4f8f45" })));
    b.build(this.root);
    this.flagpole(new Batch(), M, qx, qz + 19.5 + 0.01, 18, 3.2);
    const b2 = new Batch(); b2.add(cyl(0.08, 6.5, 8), M.steel, at(qx, 12.3 + 3.25, qz + 19.5)); b2.build(this.root);
    this.flags[this.flags.length - 1].position.set(qx + 0.08, 18 - 0.9, qz + 19.5);
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(s.sunAz ?? L.az), el = THREE.MathUtils.degToRad(s.sunEl ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 95);
    if (s.light === "golden") Rr = Math.max(Rr, 30);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i];
      m.position.x = Math.cos((i / 11) * Math.PI * 2 + 0.3) * (620 + (i % 3) * 60) + cam.position.x;
      m.position.z = Math.sin((i / 11) * Math.PI * 2 + 0.3) * (620 + (i % 3) * 60) + cam.position.z;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][i % 4];
    }
    const W = this.WU, wc = K.water;
    // farm dam: murky olive-teal stock water, not the river's clear blue
    untone("#5f7d6c", W.wNearC.value); untone("#6d8a78", W.wMidC.value); untone(s.light === "golden" ? "#b59a7c" : "#93ab9c", W.wFarC.value);
    untone(wc.crest, W.wCrest.value); untone(wc.trough, W.wTrough.value); untone(wc.glint, W.wGlint.value);
    W.wShade.value.set(...wc.shade); W.wTime.value = t;
    for (const g of this.fgs) g.o.visible = f >= g.a && f < g.b && g.a < s.b && g.b > s.a;
    // ---- moving scenery ----
    this.fan.rotation.set(0, 0, -t * 2.4);
    this.truck.pose(id, t);
    for (const fl of this.flags) {
      const p = fl.geometry.attributes.position as THREE.BufferAttribute, w = (fl.geometry as THREE.PlaneGeometry).parameters.width;
      for (let i = 0; i < p.count; i++) {
        const u = (i % 13) / 12, y = i < 13 ? w / 4 : -w / 4;
        p.setXYZ(i, u * w, y + 0.05 * w * u * Math.sin(t * 4 - u * 3), 0.14 * w * u * Math.sin(t * 5.5 - u * 5 + fl.position.z));
      }
      p.needsUpdate = true;
    }
    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right, sun: sunDir });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 2.5 * sc2 + 0.5))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e = this.fx(fi++);
      e.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e.use(!!p.soft);
      e.mesh.visible = true;
      e.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e.mesh.quaternion.copy(cam.quaternion); e.mesh.rotateZ(p.rot ?? 0); }
      e.mesh.scale.set(p.w, p.h, 1);
      fused.push(e);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e of fused) e.bind();
    return focus;
  }
}

const WATER_DECL = `#include <common>
varying vec3 vWP;
uniform vec3 wNearC, wMidC, wFarC, wCrest, wTrough, wGlint, wShade;
uniform sampler2D wNearTex, wFarTex;
uniform float wTime;`;
const WATER_COL = `
  vec3 wV = vWP - cameraPosition;
  float wd = length(wV);
  float wDep = asin(clamp(-wV.y / wd, 0.0, 1.0));
  float wf = 1.0 - smoothstep(0.0, 0.42, wDep);
  vec3 wc = mix(mix(wNearC, wMidC, smoothstep(0.0, 0.55, wf)), wFarC, smoothstep(0.55, 1.0, wf));
  vec2 wp = vWP.xz + vec2(0.08 * wTime, 0.05 * wTime);
  vec4 mk = mix(texture2D(wNearTex, wp / 8.0), texture2D(wFarTex, wp / 40.0 + 0.37), smoothstep(25.0, 90.0, wd));
  wc = mix(wc, wTrough, mk.g * 0.5);
  wc = mix(wc, wCrest, mk.r * 0.6);
  wc = mix(wc, wGlint, mk.b * (0.3 + 0.5 * wf));
  diffuseColor.rgb = wc;`;
