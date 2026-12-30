/** Pak Kum, the ladybird from design/mascot/pak-kum.svg, built from simple shapes so he can run. */
import * as THREE from 'three';

import { baguette } from './breads';
import { ball, C, Ink, stick, wire } from './ink';

const { damp, clamp, lerp, euclideanModulo } = THREE.MathUtils;
const TOP_SPEED = 7.5;

/** The body is an egg: a little wider at the bottom. */
const BODY = { y: 0.86, rx: 0.63, ry: 0.53, rz: 0.55 };
function egg() {
  const g = new THREE.SphereGeometry(1, 36, 26);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = 1 - 0.13 * p.getY(i);
    p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k);
  }
  g.computeVertexNormals();
  return g;
}

/** A thin piece lying on a rounded surface, seen from the front. `edge` gives its outline by angle. */
function patch(edge: (a: number) => [number, number], depth: (x: number, y: number) => number, lift: number) {
  const rings = 12;
  const around = 72;
  const at: number[] = [];
  const index: number[] = [];
  let mx = 0;
  let my = 0;
  for (let k = 0; k < around; k++) {
    const [x, y] = edge((k / around) * Math.PI * 2);
    mx += x / around;
    my += y / around;
  }
  for (let r = 0; r <= rings; r++) for (let k = 0; k < around; k++) {
    const [ex, ey] = edge((k / around) * Math.PI * 2);
    const x = mx + ((ex - mx) * r) / rings;
    const y = my + ((ey - my) * r) / rings;
    at.push(x, y, depth(x, y) + lift);
    const next = (k + 1) % around;
    if (r) index.push((r - 1) * around + k, r * around + k, r * around + next, (r - 1) * around + k, r * around + next, (r - 1) * around + next);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
const onBody = (x: number, y: number) => {
  const v = (y - BODY.y) / BODY.ry;
  const k = 1 - 0.13 * v;
  return BODY.rz * k * Math.sqrt(Math.max(0.02, 1 - v * v - (x / (BODY.rx * k)) ** 2));
};
const belly = (grow: number) => (a: number): [number, number] => [Math.cos(a) * (0.35 + grow) * (1 - 0.1 * Math.sin(a)), 0.86 + Math.sin(a) * (0.445 + grow)];

function buildBody() {
  const i = new Ink()
    .add(egg(), C.lady, { at: [0, BODY.y, 0], size: [BODY.rx, BODY.ry, BODY.rz] })
    .add(patch(belly(0.034), onBody, 0.012), C.ink, { line: 0 })
    .add(patch(belly(0), onBody, 0.024), C.white, { line: 0 })
    // The line between the wings.
    .add(wire(Array.from({ length: 9 }, (_, k): [number, number, number] => {
      const u = Math.PI / 2 - (k / 8) * Math.PI * 0.86;
      return [0, BODY.y + Math.sin(u) * BODY.ry, -Math.cos(u) * BODY.rz * (1 - 0.13 * Math.sin(u))];
    }), 0.02), C.ink, { line: 0 });
  for (const y of [1.04, 0.87]) {
    i.add(ball(10), C.ink, { at: [0, y, onBody(0, y) + 0.026], size: [0.028, 0.028, 0.018], line: 0 });
  }
  // Spots, as degrees around and up from the front.
  for (const [around, up, r] of [[68, 14, 0.085], [82, -28, 0.1], [118, 12, 0.105], [132, -32, 0.095], [156, 22, 0.095], [160, -14, 0.09]]) {
    for (const side of [-1, 1]) {
      const a = THREE.MathUtils.degToRad(around) * side;
      const u = THREE.MathUtils.degToRad(up);
      const k = 1 - 0.13 * Math.sin(u);
      const at = new THREE.Vector3(Math.sin(a) * Math.cos(u) * BODY.rx * k, BODY.y + Math.sin(u) * BODY.ry, Math.cos(a) * Math.cos(u) * BODY.rz * k);
      const out = new THREE.Vector3(at.x / BODY.rx ** 2, (at.y - BODY.y) / BODY.ry ** 2, at.z / BODY.rz ** 2).normalize();
      const turn = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), out));
      i.add(ball(14), C.ink, { at: [at.x, at.y, at.z], turn: [turn.x, turn.y, turn.z], size: [r, r * 1.1, 0.02], line: 0 });
    }
  }
  return i.build();
}

const SKULL = { y: 0.37, rx: 0.525, ry: 0.365, rz: 0.43 };
const onSkull = (x: number, y: number) => SKULL.rz * Math.sqrt(Math.max(0.02, 1 - (x / SKULL.rx) ** 2 - ((y - SKULL.y) / SKULL.ry) ** 2));
const onFace = (x: number, y: number) => onSkull(x, y) + 0.014;
/** The white face, with the hair coming to a point between the eyes. */
const faceEdge = (a: number): [number, number] => {
  const x = Math.cos(a) * 0.43;
  const top = Math.sin(a) > 0;
  return [x, 0.355 + Math.sin(a) * (top ? 0.265 : 0.25) - (top ? 0.13 * Math.exp(-((x / 0.11) ** 2)) : 0)];
};

function buildEye(side: number) {
  const x = 0.185 * side;
  const y = 0.385;
  const eye = new THREE.Group();
  eye.position.set(x, y, onFace(x, y) - 0.012);
  eye.rotation.y = 0.3 * side;
  const white = new Ink().add(ball(), C.ink, { at: [0, 0, -0.008], size: [0.132, 0.121, 0.045], line: 0 }).add(ball(), C.white, { size: [0.114, 0.104, 0.05], line: 0 }).build();
  const pupil = new Ink().add(ball(14), C.ink, { size: [0.042, 0.046, 0.02], line: 0 }).build();
  // The lid turns inside a flat holder, so it slides over the eye.
  const holder = new THREE.Group();
  holder.scale.set(1, 0.92, 0.5);
  const lid = new Ink().add(new THREE.SphereGeometry(0.121, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), C.lid, { line: 0 })
    .add(new THREE.TorusGeometry(0.121, 0.013, 6, 24, Math.PI), C.ink, { turn: [Math.PI / 2, 0, 0], line: 0 }).build();
  holder.add(lid);
  // Happy eyes are two arcs.
  const smile = new Ink().add(wire([[-0.1, -0.03, 0.02], [-0.05, 0.035, 0.03], [0, 0.055, 0.035], [0.05, 0.035, 0.03], [0.1, -0.03, 0.02]], 0.017), C.ink, { line: 0 }).build();
  const brow = new Ink().add(wire([[-0.095, 0, 0], [-0.04, 0.035, 0.015], [0.03, 0.035, 0.015], [0.095, 0.0, 0]], 0.016), C.ink, { line: 0 }).build();
  brow.position.set(-0.01 * side, 0.145, -0.012);
  eye.add(white, pupil, holder, smile, brow);
  return { eye, open: [white, pupil, holder], pupil, lid, smile, brow };
}

function buildHead() {
  const head = new THREE.Group();
  head.position.y = 1.26;
  const skull = new Ink()
    .add(ball(36), C.ink, { at: [0, SKULL.y, 0], size: [SKULL.rx, SKULL.ry, SKULL.rz], line: 0.012 })
    .add(patch(faceEdge, onSkull, 0.012), C.white, { line: 0 });
  for (const side of [-1, 1]) {
    skull.add(ball(18), C.ink, { at: [0.105 * side, 0.232, onFace(0.1, 0.232) + 0.012], turn: [0, 0.25 * side, -0.24 * side], size: [0.135, 0.042, 0.04], line: 0 });
    skull.add(ball(10), C.ink, { at: [0.215 * side, 0.206, onFace(0.2, 0.21) + 0.004], turn: [0, 0.4 * side, 0.1 * side], size: [0.045, 0.02, 0.02], line: 0 });
  }
  head.add(skull.build());

  const calm = new Ink().add(stick(0.011, 0.075), C.ink, { at: [0, 0.158, onFace(0, 0.158)], turn: [0, 0, Math.PI / 2], line: 0 }).build();
  const mouth = new Ink()
    .add(ball(18), C.ink, { size: [0.105, 0.075, 0.03], line: 0 })
    .add(ball(14), C.lady, { at: [0, -0.03, 0.013], size: [0.06, 0.032, 0.024], line: 0 }).build();
  mouth.position.set(0, 0.15, onFace(0, 0.15) - 0.002);
  head.add(calm, mouth);

  const eyes = [buildEye(-1), buildEye(1)];
  eyes.forEach((e) => head.add(e.eye));

  const antennae = [-1, 1].map((side) => {
    const a = new THREE.Group();
    a.position.set(0.21 * side, 0.68, 0);
    const bend = side < 0 ? 0.2 : 0.09;
    a.add(new Ink()
      .add(wire([[0, -0.03, 0], [0.01 * side, 0.12, 0], [bend * 0.45 * side, 0.21, 0], [bend * side, 0.24, 0.01]], 0.02), C.ink, { line: 0 })
      .add(ball(14), C.ink, { at: [(bend + 0.05) * side, 0.245, 0.01], size: 0.058, line: 0 }).build());
    head.add(a);
    return a;
  });
  return { head, eyes, calm, mouth, antennae };
}

function buildLeg(side: number) {
  const hip = new THREE.Group();
  hip.position.set(0.17 * side, 0.45, 0);
  const knee = new THREE.Group();
  knee.position.y = -0.19;
  hip.add(new Ink().add(stick(0.034, 0.17), C.ink, { at: [0, -0.095, 0], line: 0 }).build(), knee);
  const foot = new THREE.Group();
  foot.position.y = -0.19;
  foot.add(new Ink()
    .add(ball(18), C.ink, { at: [0.02 * side, 0.005, 0.085], turn: [0, 0.35 * side, 0], size: [0.105, 0.075, 0.19], line: 0 })
    .add(ball(8), C.white, { at: [0.06 * side, 0.055, 0.15], turn: [0.35, 0.35 * side, 0], size: [0.014, 0.01, 0.055], line: 0 }).build());
  knee.add(new Ink().add(stick(0.034, 0.17), C.ink, { at: [0, -0.095, 0], line: 0 }).build(), foot);
  return { hip, knee, foot };
}

const ARM = 0.36;
const SHOULDER = new THREE.Vector3(-0.5, 1.12, 0.14);
const DOWN = new THREE.Vector3(0, -1, 0);
const REST = new THREE.Vector3(-0.2, 0.8, 0.62);
const WAVE = new THREE.Vector3(-0.92, 1.66, 0.2);

function buildArms() {
  // His right hand goes where it is needed and the elbow follows. His left arm keeps the bread.
  const upper = new Ink().add(stick(0.038, ARM), C.ink, { at: [0, -ARM / 2, 0], line: 0 }).add(ball(12), C.ink, { at: [0, -ARM, 0], size: 0.047, line: 0 }).build();
  const lower = new Ink().add(stick(0.038, ARM), C.ink, { at: [0, -ARM / 2, 0], line: 0 }).add(ball(12), C.ink, { at: [0, -ARM, 0], size: 0.062, line: 0 }).build();

  const hold = new THREE.Group();
  hold.position.set(0.47, 1.13, 0.1);
  const bread = baguette(new Ink(), 1.02, 0.115).build();
  bread.position.set(0.1, -0.42, 0.42);
  bread.rotation.set(0.12, 0, 1.12);
  hold.add(bread, new Ink()
    .add(wire([[-0.14, 0.05, 0], [0.12, -0.08, 0.1], [0.22, -0.2, 0.2], [0.26, -0.33, 0.32], [0.12, -0.46, 0.53], [-0.06, -0.47, 0.57]], 0.038), C.ink, { line: 0 })
    .add(ball(12), C.ink, { at: [-0.07, -0.47, 0.57], size: 0.062, line: 0 }).build());
  return { upper, lower, hold };
}

export class PakKum {
  readonly root = new THREE.Group();
  readonly at = new THREE.Vector3();
  readonly velocity = new THREE.Vector3();
  private readonly figure = new THREE.Group();
  private readonly torso = new THREE.Group();
  private readonly shadow: THREE.Mesh;
  private readonly h = buildHead();
  private readonly legs = [buildLeg(-1), buildLeg(1)];
  private readonly arms = buildArms();
  private readonly hand = new THREE.Vector3();
  private readonly elbow = new THREE.Vector3();
  private readonly out = new THREE.Vector3();
  private readonly tmp = new THREE.Vector3();
  private heading = 0;
  private stride = 0;
  private run = 0;
  private lean = 0;
  private joy = 0;
  private fear = 0;
  private lagX = 0;
  private lagV = 0;
  private hopLeft = 0;
  private blink = 3;

  constructor() {
    this.torso.add(buildBody(), this.h.head, this.arms.upper, this.arms.lower, this.arms.hold);
    this.figure.add(this.torso, ...this.legs.map((l) => l.hip));
    this.shadow = new THREE.Mesh(new THREE.CircleGeometry(0.62, 28), new THREE.MeshBasicMaterial({ color: C.ink, transparent: true, opacity: 0.2, depthWrite: false }));
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.y = 0.012;
    this.root.add(this.figure, this.shadow);
    this.root.scale.setScalar(1.12);
  }

  put(x: number, z: number) {
    this.at.set(x, 0, z);
    this.velocity.set(0, 0, 0);
  }

  cheer() {
    this.hopLeft = 0.9;
  }

  get speed() {
    return Math.hypot(this.velocity.x, this.velocity.z);
  }

  /** `goal` is where to run, `look` what to look at, `hurry` how far behind the reader he is, from 0 to 1. */
  update(dt: number, time: number, goal: THREE.Vector3, look: THREE.Vector3, hurry: number, still: boolean) {
    // Running: full speed when far, easing off in the last steps.
    const dx = goal.x - this.at.x;
    const dz = goal.z - this.at.z;
    const far = Math.hypot(dx, dz);
    const top = TOP_SPEED + hurry * 26;
    const want = far < 0.12 ? 0 : Math.min(top, far * 3.4);
    const grip = 1 - Math.exp(-dt * (hurry > 0.2 ? 9 : 6.5));
    this.velocity.x += ((far ? dx / far : 0) * want - this.velocity.x) * grip;
    this.velocity.z += ((far ? dz / far : 0) * want - this.velocity.z) * grip;
    this.at.addScaledVector(this.velocity, dt);

    const speed = this.speed;
    this.run = damp(this.run, clamp(speed / 2.6, 0, 1), 10, dt);
    this.fear = damp(this.fear, hurry > 0.25 && this.hopLeft <= 0 ? 1 : 0, 6, dt);
    this.hopLeft = Math.max(0, this.hopLeft - dt);
    this.joy = damp(this.joy, this.hopLeft > 0 ? 1 : 0, 12, dt);

    // Facing: where he runs, or towards the pointer when he stands.
    const toLook = Math.atan2(look.x - this.at.x, Math.max(2.5, look.z - this.at.z));
    const wantHeading = speed > 0.7 ? Math.atan2(this.velocity.x, this.velocity.z) : clamp(toLook * 0.55, -0.7, 0.7);
    const turn = euclideanModulo(wantHeading - this.heading + Math.PI, Math.PI * 2) - Math.PI;
    this.heading += turn * (1 - Math.exp(-dt * 9));

    // Steps follow the distance covered, so the feet never slide.
    this.stride += (speed * dt * 4.4) / (1 + speed * 0.06);
    const s = Math.sin(this.stride);
    const c = Math.cos(this.stride);
    const run = this.run;
    const breathe = still ? 0 : Math.sin(time * 1.9) * (1 - run);
    const hop = this.hopLeft > 0 ? Math.abs(Math.sin((this.hopLeft / 0.9) * Math.PI * 2)) * 0.42 : 0;

    this.root.position.set(this.at.x, 0, this.at.z);
    this.figure.rotation.y = this.heading;
    this.figure.position.y = Math.abs(c) * 0.1 * run + hop;
    this.shadow.scale.setScalar(1 - (this.figure.position.y / 0.52) * 0.35);

    this.lean = damp(this.lean, clamp(speed * 0.035, 0, 0.32), 8, dt);
    this.torso.rotation.set(this.lean, s * 0.1 * run, c * 0.07 * run);
    this.torso.scale.set(1 - breathe * 0.006, 1 + breathe * 0.012, 1);

    this.legs.forEach(({ hip, knee, foot }, i) => {
      const k = i ? -s : s;
      const lift = i ? -c : c;
      hip.rotation.x = -k * 0.95 * run - this.joy * 0.25;
      knee.rotation.x = Math.max(0, lift) * 1.25 * run + this.joy * hop;
      foot.rotation.x = -Math.max(0, lift) * 0.35 * run;
    });

    // The free arm rests on his belly, swings when he runs and waves when he is happy.
    const { upper, lower, hold } = this.arms;
    const j = this.joy;
    const hand = this.hand.copy(REST).lerp(this.tmp.set(-0.66, 0.86 + Math.abs(s) * 0.1, 0.16 + s * 0.42), run).lerp(this.tmp.copy(WAVE).setX(WAVE.x + Math.sin(time * 16) * 0.09), j);
    const reach = this.tmp.copy(hand).sub(SHOULDER);
    const span = Math.min(reach.length(), ARM * 1.98);
    reach.normalize();
    // The elbow points out to the side and a little back.
    const out = this.out.set(-1, -0.15, -0.35);
    out.addScaledVector(reach, -out.dot(reach)).normalize();
    const bend = Math.sqrt(Math.max(0, ARM * ARM - (span / 2) ** 2));
    const elbow = this.elbow.copy(SHOULDER).addScaledVector(reach, span / 2).addScaledVector(out, bend);
    upper.position.copy(SHOULDER);
    upper.quaternion.setFromUnitVectors(DOWN, this.tmp.copy(elbow).sub(SHOULDER).normalize());
    lower.position.copy(elbow);
    lower.quaternion.setFromUnitVectors(DOWN, this.tmp.copy(hand).sub(elbow).normalize());
    hold.rotation.set(-s * 0.12 * run - j * 0.5, 0, j * 0.35);

    // Antennae swing behind the head like springs.
    const push = -(this.velocity.x * Math.cos(this.heading) - this.velocity.z * Math.sin(this.heading)) * 0.05 + (turn > 0 ? -1 : 1) * Math.min(0.5, Math.abs(turn)) * 0.4;
    this.lagV += ((push - this.lagX) * 120 - this.lagV * 9) * dt;
    this.lagX = clamp(this.lagX + this.lagV * dt, -0.7, 0.7);
    this.h.antennae.forEach((a, i) => a.rotation.set(-this.lean * 1.6 - Math.abs(c) * 0.22 * run + this.fear * 0.15, 0, this.lagX + (i ? -1 : 1) * this.fear * 0.12));

    this.pullFace(dt, look, still);
  }

  private pullFace(dt: number, look: THREE.Vector3, still: boolean) {
    const { head, eyes, calm, mouth } = this.h;
    const side = Math.atan2(look.x - this.at.x, Math.max(1.5, look.z - this.at.z)) - this.heading;
    const up = clamp((look.y - 1.8) * 0.12, -0.3, 0.35);
    head.rotation.y = damp(head.rotation.y, clamp(side * 0.5, -0.5, 0.5) * (1 - this.run * 0.6), 7, dt);
    head.rotation.x = damp(head.rotation.x, -up * 0.6 - this.lean * 0.55, 7, dt);

    this.blink -= dt;
    if (this.blink < 0) this.blink = 2.4 + Math.random() * 3.2;
    const shut = !still && this.blink < 0.13 ? 1 : 0;
    const happy = this.joy > 0.5;
    for (const [i, e] of eyes.entries()) {
      e.open.forEach((o) => (o.visible = !happy));
      e.smile.visible = happy;
      e.pupil.position.set(damp(e.pupil.position.x, clamp(side * 0.09, -0.052, 0.052), 12, dt), damp(e.pupil.position.y, lerp(-0.026 + up * 0.09, 0, this.fear), 12, dt), 0.044);
      e.pupil.scale.setScalar(lerp(1, 0.62, this.fear));
      // 0 covers the top half: his usual tired look.
      e.lid.rotation.x = shut ? 1.25 : lerp(0.1, -1.5, this.fear);
      e.brow.position.y = lerp(0.145, 0.175, Math.max(this.fear, this.joy));
      e.brow.rotation.z = lerp(0.12, 0.38, this.fear) * (i ? -1 : 1);
    }
    const open = Math.max(this.fear, this.joy);
    calm.visible = open < 0.25;
    mouth.visible = open >= 0.25;
    mouth.scale.set(lerp(1.15, 0.72, this.fear), lerp(0.85, 1.15, this.fear) * open, 1);
  }
}
