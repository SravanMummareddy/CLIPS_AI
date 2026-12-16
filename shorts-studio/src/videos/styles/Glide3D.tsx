// The same beat as a real 3D toon scene: the camera orbits the aircraft, which flat styles cannot do.
import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { H, Say, W, ease, rnd } from "./lib";

const STOP = 76, LEN = 165;
const ramp = (() => { const t = new THREE.DataTexture(new Uint8Array([120, 120, 120, 255, 205, 205, 205, 255, 255, 255, 255, 255]), 3, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
/** toon mesh with an ink outline (back faces pushed outwards along the normals) */
const Toon: React.FC<{ g: THREE.BufferGeometry; c: string; ink?: number } & Record<string, any>> = ({ g, c, ink = 0.035, ...p }) => {
  const line = useMemo(() => { const m = new THREE.MeshBasicMaterial({ color: "#1b1730", side: THREE.BackSide }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <begin_vertex>", `vec3 transformed = position + normalize(normal) * ${ink.toFixed(3)};`); }; return m; }, [ink]);
  return <group {...p}><mesh geometry={g} castShadow><meshToonMaterial color={c} gradientMap={ramp} side={THREE.DoubleSide} /></mesh>{ink > 0 && <mesh geometry={g} material={line} />}</group>;
};
const slab = (pts: [number, number][], d: number) => { const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }); g.translate(0, 0, -d / 2); return g; };

const Scene: React.FC = () => {
  const f = useCurrentFrame(), { camera } = useThree();
  const G = useMemo(() => ({
    body: new THREE.LatheGeometry([[0.02, -4.6], [0.16, -4.4], [0.4, -3.4], [0.62, -2.2], [0.64, 0], [0.64, 2.9], [0.56, 3.6], [0.38, 4.1], [0.16, 4.38], [0.01, 4.42]].map(([r, y]) => new THREE.Vector2(r, y)), 40).rotateZ(-Math.PI / 2),
    band: new THREE.CylinderGeometry(0.655, 0.655, 0.9, 40, 1, true).rotateZ(-Math.PI / 2),
    wing: slab([[1.0, 0.4], [-0.9, 4.9], [-1.5, 4.9], [-1.1, 0.4]], 0.1).rotateX(Math.PI / 2),
    stab: slab([[-3.2, 0.2], [-4.1, 1.8], [-4.5, 1.8], [-4.2, 0.2]], 0.07).rotateX(Math.PI / 2),
    fin: slab([[-2.9, 0.4], [-4.1, 2.2], [-4.7, 2.2], [-4.3, 0.3]], 0.1),
    eng: new THREE.CylinderGeometry(0.36, 0.28, 1.3, 24).rotateZ(-Math.PI / 2), hub: new THREE.CylinderGeometry(0.29, 0.29, 0.06, 24).rotateZ(-Math.PI / 2),
    win: new THREE.BoxGeometry(0.13, 0.17, 0.03), ball: new THREE.IcosahedronGeometry(1, 4), cone: new THREE.ConeGeometry(0.5, 1.5, 10), glass: new THREE.SphereGeometry(0.43, 20, 14),
  }), []);
  const fall = ease(f, STOP, LEN), a = ease(f, 0, LEN, 0.55, 2.25), r = ease(f, 0, LEN, 12.5, 10), y = -fall * 1.5;
  camera.position.set(Math.cos(a) * r, 2.6 - fall * 0.6, Math.sin(a) * r); camera.lookAt(0, y * 0.6, 0); camera.updateProjectionMatrix();
  const wrap = (v: number, n: number) => ((v % n) + n) % n - n / 2;
  return <>
    <color attach="background" args={["#a9dcf5"]} /><fog attach="fog" args={["#a9dcf5", 24, 95]} />
    <hemisphereLight args={["#ffffff", "#88a0c0", 1.5]} /><directionalLight position={[6, 12, 7]} intensity={2.6} />
    <group position={[0, y, 0]} rotation={[Math.sin(f / 22) * 0.06, 0, -fall * 0.13]}>
      <Toon g={G.body} c="#fffaf0" /><Toon g={G.band} c="#e4573d" ink={0} position={[-2.0, 0, 0]} />
      <Toon g={G.glass} c="#27364f" ink={0} position={[3.62, 0.19, 0]} scale={[1, 0.95, 1.05]} />
      {[1, -1].map((s) => <group key={s} scale={[1, 1, s]}>
        <Toon g={G.wing} c="#b9c6d6" position={[0, -0.22, 0]} /><Toon g={G.stab} c="#e4573d" position={[0, 0.12, 0]} />
        <Toon g={G.eng} c="#3c4c69" position={[0.75, -0.68, 1.75]} /><Toon g={G.hub} c={f < STOP ? "#ffb13d" : "#10131f"} ink={0} position={[0.08, -0.68, 1.75]} />
        {Array.from({ length: 15 }, (_, i) => <mesh key={i} geometry={G.win} position={[-1.35 + i * 0.29, 0.17, 0.625]}><meshBasicMaterial color="#27364f" /></mesh>)}
        {f < STOP + 20 && Array.from({ length: 6 }, (_, i) => { const t = ((f + i * 5) % 30) / 30; return f - t * 30 > STOP ? null : <mesh key={i} geometry={G.ball} position={[-0.2 - t * 5, -0.68, 1.75]} scale={0.12 + t * 0.3}><meshBasicMaterial color="#ffffff" transparent opacity={0.75 * (1 - t)} /></mesh>; })}
      </group>)}
      <Toon g={G.fin} c="#e4573d" />
    </group>
    {Array.from({ length: 26 }, (_, i) => <group key={i} position={[wrap(rnd(i) * 90 - f * 0.28, 90), -5 + rnd(i + 50) * 9 - (Math.abs(rnd(i + 90) - 0.5) < 0.13 ? 7 : 0), (rnd(i + 90) - 0.5) * 70]} scale={1 + rnd(i + 7) * 1.2}>
      {[[0, 0, 0, 1], [1.1, -0.15, 0.2, 0.75], [-1.1, -0.2, 0, 0.7], [0.4, 0.5, 0.1, 0.7]].map(([x, yy, z, s], k) => <mesh key={k} geometry={G.ball} position={[x, yy, z]} scale={[s * 1.1, s * 0.75, s]}><meshToonMaterial color="#ffffff" gradientMap={ramp} /></mesh>)}</group>)}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -16, 0]}><circleGeometry args={[280, 64]} /><meshToonMaterial color="#8fb96a" gradientMap={ramp} /></mesh>
    {Array.from({ length: 60 }, (_, i) => { const fx = wrap(rnd(i + 200) * 110 - f * 0.28, 110), fz = (rnd(i + 300) - 0.5) * 100; return i % 3 === 0
      ? <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[fx, -15.95 + i * 0.002, fz]}><planeGeometry args={[10 + rnd(i) * 10, 8 + rnd(i + 1) * 8]} /><meshToonMaterial color={["#e3b94f", "#a9c66c", "#d59b47"][(i / 3) % 3]} gradientMap={ramp} /></mesh>
      : <mesh key={i} geometry={G.cone} position={[fx, -15.2, fz]}><meshToonMaterial color="#2f6b4f" gradientMap={ramp} /></mesh>; })}
  </>;
};
export const ToonGlide3D: React.FC = () => (
  <AbsoluteFill><ThreeCanvas width={W} height={H} camera={{ fov: 38, near: 0.1, far: 300 }} gl={{ antialias: true }}><Scene /></ThreeCanvas><Say id="glide" at={8} /></AbsoluteFill>
);
