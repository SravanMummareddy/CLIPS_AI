// Rigid-body physics (matter-js) for the seesaw sample: solid blocks collide, stack, slide and never pass through each other.
// Fixed time step from frame 0, so every render worker computes the identical result.
import Matter from "matter-js";
export type Kind = "lb" | "kg" | "plank";
export type Pose = { id: number; kind: Kind; s: number; x: number; y: number; a: number };
export const FLOOR = 930, PIVOT = { x: 960, y: 742 }, PLANK = { w: 1080, h: 34 };
const LB = 112, KG = LB * Math.sqrt(2.2046); // same density in 2D, so the kilo really is 2.2 times heavier
// [frame, kind, x]
export const DROPS: [number, Kind, number][] = [[0, "lb", 560], [14, "lb", 575], [46, "kg", 1330], [60, "kg", 1345], [92, "lb", 900], [98, "kg", 1010], [105, "lb", 1120], [111, "lb", 800], [118, "kg", 640]];
const SUB = 8;

export const simulate = (frames: number) => {
  const e = Matter.Engine.create({ positionIterations: 14, velocityIterations: 12 }); e.gravity.scale = 0.0021;
  const wall = { isStatic: true, friction: 0.8 };
  const plank = Matter.Bodies.rectangle(PIVOT.x, PIVOT.y, PLANK.w, PLANK.h, { density: 0.0012, friction: 0.75, frictionAir: 0.012 });
  const statics = [Matter.Bodies.rectangle(960, FLOOR + 200, 4000, 400, wall), Matter.Bodies.rectangle(-60, 400, 200, 3000, wall), Matter.Bodies.rectangle(1980, 400, 200, 3000, wall),
    Matter.Bodies.fromVertices(PIVOT.x, 0, [[{ x: 0, y: 0 }, { x: 78, y: 152 }, { x: -78, y: 152 }]], wall)];
  Matter.Body.setPosition(statics[3], { x: PIVOT.x, y: FLOOR - 152 / 3 });
  Matter.Composite.add(e.world, [...statics, plank, Matter.Constraint.create({ pointA: { ...PIVOT }, bodyB: plank, pointB: { x: 0, y: 0 }, length: 0, stiffness: 1 })]);
  const bodies: { b: Matter.Body; kind: Kind; s: number }[] = [{ b: plank, kind: "plank", s: 0 }];
  const out: Pose[][] = []; let worst = 0;
  for (let f = 0; f < frames; f++) {
    for (const [at, kind, x] of DROPS) if (at === f) {
      const s = kind === "kg" ? KG : LB, b = Matter.Bodies.rectangle(x, -120, s, s, { density: 0.0012, friction: 0.6, restitution: 0.12, angle: ((at % 7) - 3) * 0.05 });
      bodies.push({ b, kind, s }); Matter.Composite.add(e.world, b);
    }
    for (let k = 0; k < SUB; k++) Matter.Engine.update(e, 1000 / 30 / SUB);
    for (const p of e.pairs.list) if (p.isActive) worst = Math.max(worst, p.collision.depth);
    out.push(bodies.map(({ b, kind, s }, id) => ({ id, kind, s, x: b.position.x, y: b.position.y, a: b.angle })));
  }
  return { out, worst };
};
