import * as THREE from 'three';

import { ball, C, drawMany, Ink, stick, type Shape } from './ink';

/** Every bread stands on y = 0 and is about half a unit wide. */
const recipes = {
  bun() {
    const i = new Ink().add(ball(), C.crust, { at: [0, 0.16, 0], size: [0.27, 0.17, 0.21], line: 0.022 });
    for (const x of [-0.1, 0.01, 0.12]) i.add(stick(0.012, 0.12), C.ink, { at: [x, 0.31 - x * x * 2.2, 0.06], turn: [1.2, 0, 0.5], line: 0 });
    return i;
  },
  croissant() {
    const i = new Ink();
    for (let k = -3; k <= 3; k++) {
      const a = k * 0.36;
      const r = 0.16 - Math.abs(k) * 0.028;
      i.add(ball(16), k % 2 ? C.crustDark : C.crust, { at: [Math.sin(a) * 0.27, r * 0.95, 0.12 - Math.cos(a) * 0.2 + 0.1], turn: [0, -a, 0], size: [r * 0.72, r, r * 1.05], line: 0.02 });
    }
    return i;
  },
  donut() {
    const i = new Ink()
      .add(new THREE.TorusGeometry(0.16, 0.095, 12, 24), C.crust, { at: [0, 0.1, 0], turn: [Math.PI / 2, 0, 0], line: 0.022 })
      .add(new THREE.TorusGeometry(0.16, 0.088, 12, 24), C.pink, { at: [0, 0.125, 0], turn: [Math.PI / 2, 0, 0], line: 0 });
    for (let k = 0; k < 9; k++) {
      const a = k * 0.7;
      i.add(stick(0.011, 0.03), k % 3 ? C.lady : C.white, { at: [Math.cos(a) * 0.16, 0.212, Math.sin(a) * 0.16], turn: [Math.PI / 2, 0, a * 2.3], line: 0 });
    }
    return i;
  },
  choc() {
    return new Ink()
      .add(ball(), C.crust, { at: [0, 0.13, 0], size: [0.25, 0.14, 0.2], line: 0.022 })
      .add(ball(), C.choc, { at: [0, 0.175, 0], size: [0.215, 0.12, 0.17], line: 0 });
  },
  loaf() {
    const s = new THREE.Shape();
    s.moveTo(-0.2, 0).lineTo(-0.2, 0.2).bezierCurveTo(-0.34, 0.4, -0.12, 0.44, 0, 0.42).bezierCurveTo(0.12, 0.44, 0.34, 0.4, 0.2, 0.2).lineTo(0.2, 0).closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.34, bevelEnabled: false, curveSegments: 8 });
    const cut = new THREE.ShapeGeometry(s, 8);
    return new Ink().add(g, C.crustDark, { at: [0, 0, -0.17], line: 0.022 }).add(cut, C.cream, { at: [0, 0.025, 0.176], size: [0.86, 0.87, 1], line: 0 });
  },
  baguette: () => baguette(new Ink(), 0.62, 0.095),
} satisfies Record<string, () => Ink>;

/** The long bread, lying along x. Pak Kum carries one too. */
export function baguette(ink: Ink, length: number, radius: number) {
  ink.add(stick(radius, length), C.crust, { at: [0, radius, 0], turn: [0, 0, Math.PI / 2], line: 0.022 });
  const n = Math.round(length / 0.17);
  for (let k = 0; k < n; k++) {
    const x = ((k + 0.5) / n - 0.5) * length;
    ink.add(stick(radius * 0.13, radius * 1.1), C.ink, { at: [x, radius * 1.72, radius * 0.72], turn: [0.8, 0, 0.75], line: 0 });
  }
  return ink;
}

export type Bread = keyof typeof recipes;
export const KINDS = Object.keys(recipes) as Bread[];

const made = new Map<Bread, Shape>();
export function breadShape(kind: Bread) {
  let shape = made.get(kind);
  if (!shape) made.set(kind, (shape = recipes[kind]().shape()));
  return shape;
}

export type Spot = { kind: Bread; x: number; y: number; z: number; turn?: number; size?: number };

export function shelfOf(spots: Spot[]) {
  const group = new THREE.Group();
  for (const kind of KINDS) {
    const mine = spots.filter((s) => s.kind === kind);
    if (!mine.length) continue;
    group.add(drawMany(breadShape(kind), mine.map(({ x, y, z, turn = 0, size = 1 }) =>
      new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn), new THREE.Vector3(size, size, size)))));
  }
  return group;
}
