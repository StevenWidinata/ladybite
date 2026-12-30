/**
 * One long street scene, cut open like a doll's house. Scrolling moves the camera to the right:
 * shop front, shelves, photo corner, owner's desk, pick-up table, and the street after closing.
 */
import * as THREE from 'three';

import { shelfOf, type Bread, type Spot } from './breads';
import { C, ball, draw, Ink, sheet, stick, type Shape } from './ink';

const WALL = -2.6;
const TOP = 14;
/** Where each room starts and ends, in x. */
const ROOMS = [
  { from: 9, to: 26, wall: C.lamp, skirt: '#f0bf62' },
  { from: 26, to: 44, wall: C.mint, skirt: '#94c5a6' },
  { from: 44, to: 60, wall: C.peach, skirt: '#e3a684' },
  { from: 60, to: 77, wall: C.cream, skirt: '#efd6a4' },
];

const font = (size: number, family = 'Gantari', weight = 700) => `${weight} ${size}px ${family}`;

function figure(file: string, h: number) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry((h * 600) / 648, h), new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.35 }));
  mesh.visible = false;
  new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}art/${file}.webp`, (map) => {
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    mesh.material.map = map;
    mesh.material.needsUpdate = true;
    mesh.visible = true;
  });
  return mesh;
}

/** Three planks with bread. The same order every visit, so nothing jumps between loads. */
function shelves(ink: Ink, x: number, wide: number, rows: number[], fill: Bread[][]): Spot[] {
  const spots: Spot[] = [];
  rows.forEach((y, r) => {
    ink.box(wide, 0.13, 0.95, C.wood, { at: [x, y, WALL + 0.5] });
    for (const side of [-1, 1]) ink.box(0.12, 0.42, 0.5, C.woodDark, { at: [x + side * (wide / 2 - 0.5), y - 0.27, WALL + 0.28], line: 0.028 });
    const row = fill[r];
    row.forEach((kind, i) => spots.push({ kind, x: x + ((i + 0.5) / row.length - 0.5) * (wide - 0.5), y: y + 0.065, z: WALL + 0.55, turn: ((i * 37) % 7) * 0.07 - 0.2, size: 1.5 }));
  });
  return spots;
}

function giftBox(): { base: Shape; lid: Shape } {
  const base = new Ink().box(1, 0.72, 0.9, C.peach, { at: [0, 0.36, 0] }).box(0.18, 0.7, 0.93, C.lady, { at: [0, 0.36, 0], line: 0 });
  const lid = new Ink().box(1.12, 0.2, 1.02, C.crust, { at: [0, 0.1, 0] }).box(0.19, 0.205, 1.04, C.lady, { at: [0, 0.1, 0], line: 0 })
    .add(new THREE.TorusGeometry(0.13, 0.05, 8, 18), C.lady, { at: [-0.15, 0.29, 0], turn: [0, 0.3, 0.5], line: 0.022 })
    .add(new THREE.TorusGeometry(0.13, 0.05, 8, 18), C.lady, { at: [0.15, 0.29, 0], turn: [0, -0.3, -0.5], line: 0.022 })
    .add(ball(12), C.lady, { at: [0, 0.23, 0.02], size: 0.075, line: 0.018 });
  return { base: base.shape(), lid: lid.shape() };
}

export function buildWorld() {
  const world = new THREE.Group();
  const ink = new Ink();
  const breads: Spot[] = [];

  // Street, then one floor through every room, then street again.
  ink.box(34, 0.3, 11, C.stone, { at: [-8, -0.15, 1.6], line: 0 }).box(34, 0.34, 0.4, C.stoneDark, { at: [-8, -0.17, 5.4], line: 0.03 });
  ink.box(34, 0.3, 11, C.stone, { at: [94, -0.15, 1.6], line: 0 }).box(34, 0.34, 0.4, C.stoneDark, { at: [94, -0.17, 5.4], line: 0.03 });
  for (const x0 of [-24, 78]) for (let k = 0; k < 10; k++) ink.box(0.035, 0.01, 8.2, C.stoneDark, { at: [x0 + k * 3.3, 0.005, 1.1], line: 0 });
  ink.box(68, 0.3, 9, C.wood, { at: [43, -0.15, 1.1] });
  for (let k = 0; k < 5; k++) ink.box(68, 0.01, 0.035, C.woodDark, { at: [43, 0.006, -1.4 + k * 1.45], line: 0 });

  for (const r of ROOMS) {
    const w = r.to - r.from;
    ink.box(w, TOP, 0.2, r.wall, { at: [r.from + w / 2, TOP / 2, WALL - 0.1], line: 0 });
    ink.box(w, 0.42, 0.1, r.skirt, { at: [r.from + w / 2, 0.21, WALL + 0.05], line: 0.026 });
    // Cut edge of the wall between two rooms.
    ink.box(0.42, TOP, 3.2, C.cream, { at: [r.from, TOP / 2, WALL + 1.5] });
  }
  ink.box(0.42, TOP, 3.2, C.cream, { at: [77, TOP / 2, WALL + 1.5] });

  /* ---------- 19.00, outside the shop ---------- */
  const F = 4.2; // middle of the shop front
  ink.box(7.8, 5.9, 0.3, C.leaf, { at: [F, 2.95, -1.35] });
  ink.box(4.5, 2.7, 0.1, C.lamp, { at: [F - 1.2, 2.25, -1.17] });
  ink.box(4.8, 0.2, 0.5, C.wood, { at: [F - 1.2, 0.84, -1] });
  ink.box(0.09, 2.7, 0.1, C.ink, { at: [F - 1.2, 2.25, -1.08], line: 0 });
  ink.box(1.7, 3.1, 0.12, C.leafDark, { at: [F + 2.6, 1.55, -1.16] }).box(1.15, 1.5, 0.08, C.lamp, { at: [F + 2.6, 2.05, -1.08] });
  ink.add(ball(12), C.amber, { at: [F + 1.98, 1.2, -0.98], size: 0.09, line: 0.018 });
  ink.box(4, 0.09, 0.4, C.woodDark, { at: [F - 1.2, 2.05, -0.95], line: 0.022 });
  (['croissant', 'bun', 'loaf', 'donut', 'choc'] as Bread[]).forEach((kind, i) => breads.push({ kind, x: F - 2.94 + i * 0.87, y: 0.95, z: -0.93, turn: 0.2 - i * 0.05, size: 1.35 }));
  (['donut', 'baguette', 'bun', 'donut'] as Bread[]).forEach((kind, i) => breads.push({ kind, x: F - 2.6 + i * 0.95, y: 2.1, z: -0.93, turn: i * 0.1 - 0.2, size: 1.3 }));
  // Awning: striped tongues with round ends.
  for (let k = 0; k < 7; k++) {
    const x = F - 3.45 + k * 1.15;
    const color = k % 2 ? C.cream : C.lady;
    ink.box(1.15, 0.08, 1.7, color, { at: [x, 4.12, -0.45], turn: [0.42, 0, 0], line: 0.03 });
    ink.add(new THREE.CylinderGeometry(0.575, 0.575, 0.07, 20, 1, false, -Math.PI / 2, Math.PI), color, { at: [x, 3.79, 0.33], turn: [Math.PI / 2, 0, 0], line: 0.03 });
  }
  ink.box(5, 1.15, 0.2, C.leafDark, { at: [F, 5.35, -1.05] });
  ink.box(8.3, 0.34, 0.8, C.leafDark, { at: [F, 6.05, -1.25] });
  const sign = sheet(5, 1.1, (c, w, h) => {
    c.font = font(0.94, 'Agbalumo', 400);
    c.fillStyle = C.cream;
    c.textAlign = 'center';
    c.fillText('Ladybite', w / 2, h * 0.79);
  });
  sign.position.set(F, 5.35, -0.93);
  world.add(sign);

  // Night: houses far away. No lit windows where the text stands.
  const houses = (x0: number, list: number[][], lit: (x: number) => boolean) => {
    for (const [x, w, h] of list) {
      ink.box(w, h, 0.4, C.nightSoft, { at: [x0 + x, h / 2 - 0.3, -7.5], line: 0 });
      for (let a = 0; a < Math.floor(w / 0.95); a++) for (let b = 0; b < Math.floor(h / 1.2); b++) {
        if (lit(x) && (a * 7 + b * 5 + Math.round(x)) % 3 === 0) ink.box(0.32, 0.46, 0.05, C.lamp, { at: [x0 + x - w / 2 + 0.6 + a * 0.95, 0.9 + b * 1.15, -7.28], line: 0 });
      }
    }
  };
  houses(-8, [[-12, 4, 5.2], [-7.6, 3.2, 3.6], [-3.6, 3.4, 4.6], [0.6, 3, 3.2]], () => false);
  houses(87.5, [[-6, 4, 4.4], [-1.6, 3.4, 5.8], [2.6, 3.4, 3.6], [6.8, 3.8, 5], [11.4, 3.6, 3.4], [16, 4, 5.4]], (x) => x > 1);

  /* ---------- Bread that is still there ---------- */
  breads.push(...shelves(ink, 20.6, 8.2, [1.35, 2.75, 4.15], [
    ['loaf', 'loaf', 'bun', 'bun', 'croissant', 'croissant', 'baguette'],
    ['donut', 'donut', 'choc', 'choc', 'croissant', 'bun', 'loaf', 'donut'],
    ['croissant', 'bun', 'baguette', 'loaf', 'choc', 'donut'],
  ]));
  const clock = new THREE.Group();
  clock.position.set(20.6, 6.1, WALL + 0.12);
  clock.add(new Ink().add(new THREE.CylinderGeometry(0.85, 0.85, 0.16, 40), C.lady, { turn: [Math.PI / 2, 0, 0], line: 0.035 })
    .add(new THREE.CylinderGeometry(0.68, 0.68, 0.18, 40), C.white, { turn: [Math.PI / 2, 0, 0], line: 0 }).build());
  const dial = new Ink();
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    dial.box(0.035, k % 3 ? 0.07 : 0.14, 0.02, C.ink, { at: [Math.sin(a) * 0.57, Math.cos(a) * 0.57, 0.1], turn: [0, 0, -a], line: 0 });
  }
  clock.add(dial.build());
  const hand = (length: number, width: number) => {
    const g = new Ink().add(stick(width, length), C.ink, { at: [0, length / 2, 0.12], line: 0 }).build();
    clock.add(g);
    return g;
  };
  const hands = { hour: hand(0.3, 0.036), minute: hand(0.46, 0.024) };
  world.add(clock);

  /* ---------- The photo ---------- */
  const P = 30.6;
  breads.push(...shelves(ink, P, 5.1, [2.75, 4.15], [['donut', 'croissant', 'bun', 'choc'], ['croissant', 'bun', 'loaf', 'donut']]));
  // Staff behind a low counter.
  ink.box(3.6, 1.5, 1, C.leaf, { at: [P + 4.35, 0.75, -1.2] }).box(3.9, 0.16, 1.2, C.wood, { at: [P + 4.35, 1.58, -1.2] });
  const staff = figure('staff', 3);
  staff.position.set(P + 4.35, 2.95, -1.75);
  world.add(staff);
  // The camera frame closes around the shelf when the camera arrives.
  const finder = new THREE.Group();
  finder.position.set(P, 3.6, -0.9);
  const corners = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([sx, sy]) => {
    const g = new Ink().box(0.9, 0.12, 0.08, C.white, { at: [-sx * 0.39, 0, 0], line: 0.03 }).box(0.12, 0.9, 0.08, C.white, { at: [0, -sy * 0.39, 0], line: 0.03 }).build();
    finder.add(g);
    return { g, sx, sy };
  });
  world.add(finder);
  const tag = sheet(1.9, 0.66, (c, w, h) => {
    c.fillStyle = C.ink;
    c.beginPath();
    c.roundRect(0, 0, w, h, 0.16);
    c.fill();
    c.font = font(0.4);
    c.fillStyle = C.white;
    c.textAlign = 'center';
    c.fillText('8 roti', w / 2, h * 0.71);
  });
  tag.position.set(P, 5.44, -0.75);
  world.add(tag);

  /* ---------- The owner decides ---------- */
  const O = 56;
  ink.box(6.4, 1.5, 1.2, C.woodDark, { at: [O, 0.75, -1.1] }).box(6.8, 0.17, 1.45, C.wood, { at: [O, 1.58, -1.1] });
  const owner = figure('owner', 3.2);
  owner.position.set(O + 1.5, 3.05, -1.75);
  world.add(owner);
  const note = sheet(2.7, 3.5, (c, w, h) => {
    c.beginPath();
    c.moveTo(0.05, 0.05);
    c.lineTo(w - 0.05, 0.05);
    c.lineTo(w - 0.05, h - 0.2);
    for (let k = 9; k >= 0; k--) c.lineTo(0.05 + ((w - 0.1) * (k + 0.5)) / 10, h - (k % 2 ? 0.2 : 0.05));
    c.closePath();
    c.fillStyle = '#fffdf6';
    c.fill();
    c.lineWidth = 0.07;
    c.lineJoin = 'round';
    c.strokeStyle = C.ink;
    c.stroke();
    c.fillStyle = C.ink;
    c.font = font(0.31);
    c.fillText('Usulan Pak Kum', 0.25, 0.56);
    c.fillStyle = C.leaf;
    c.font = font(0.31);
    c.fillText('5 paket kejutan', 0.25, 1.2);
    c.fillStyle = C.ink;
    c.font = font(0.25, 'Gantari', 400);
    c.fillText('Isi 3 roti per paket', 0.25, 1.6);
    c.fillText('Harga etalase tetap', 0.25, 1.95);
  }, 200);
  note.position.set(O - 1.9, 3.5, -1.0);
  note.rotation.z = 0.03;
  world.add(note);
  const stamp = sheet(1.75, 0.95, (c, w, h) => {
    c.strokeStyle = C.leaf;
    c.fillStyle = C.leaf;
    c.lineWidth = 0.09;
    c.beginPath();
    c.roundRect(0.08, 0.08, w - 0.16, h - 0.16, 0.14);
    c.stroke();
    c.font = font(0.62);
    c.textAlign = 'center';
    c.fillText('ACC', w / 2, h * 0.735);
  }, 200);
  stamp.position.set(O - 1.75, 2.45, -0.9);
  world.add(stamp);

  /* ---------- The surprise boxes ---------- */
  const B = 65.2;
  ink.box(7, 0.18, 1.8, C.wood, { at: [B, 1.45, -0.9] });
  for (const x of [-3.1, 3.1]) ink.box(0.24, 1.4, 1.4, C.woodDark, { at: [B + x, 0.7, -0.9] });
  const buyer = figure('buyer', 3.3);
  buyer.position.set(B + 1.9, 3.05, -1.9);
  world.add(buyer);
  const { base, lid } = giftBox();
  const inside: Bread[] = ['croissant', 'donut', 'bun', 'choc', 'croissant'];
  const boxes = [-2.75, -1.45, -0.15, -2.1, -0.8].map((x, i) => {
    const box = new THREE.Group();
    const top = i > 2;
    box.position.set(B + x, top ? 2.46 : 1.54, top ? -1 : -0.85);
    const cover = draw(lid);
    cover.position.y = 0.72;
    box.add(draw(base), cover);
    box.scale.setScalar(top ? 0.98 : 1);
    world.add(box);
    // Only the upper boxes open, or the lids would hit the row above.
    return { cover, opens: top, bread: top ? { kind: inside[i], x: B + x, y: 3.05, z: -0.95 } : null };
  });
  for (const b of boxes) if (b.bread) breads.push({ ...b.bread, kind: b.bread.kind, size: 1.35 });
  // Flags along the wall.
  for (let k = 0; k < 9; k++) {
    const t = k / 8 - 0.5;
    const flag = new THREE.ConeGeometry(0.34, 0.62, 3);
    ink.add(flag, k % 2 ? C.lady : C.leaf, { at: [B + t * 8.4, 6.1 + t * t * 3.4, WALL + 0.12], turn: [Math.PI, 0, t * 0.7], size: [1, 1, 0.1], line: 0.028 });
  }

  /* ---------- 21.00, the street after closing ---------- */
  const E = 88.6;
  ink.box(0.24, 6.2, 0.24, C.ink, { at: [E + 4.6, 3.1, -1.8], line: 0 }).box(1.5, 0.16, 0.16, C.ink, { at: [E + 4, 6.15, -1.8], line: 0 });
  ink.add(new THREE.CylinderGeometry(0.2, 0.52, 0.55, 18), C.leafDark, { at: [E + 3.4, 5.85, -1.8] }).add(ball(16), C.lamp, { at: [E + 3.4, 5.56, -1.8], size: 0.26, line: 0.02 });
  // A bench, and a board that tells how the evening ended.
  ink.box(3.4, 0.16, 0.9, C.wood, { at: [E + 2.6, 0.92, -1.5] }).box(3.4, 0.7, 0.12, C.wood, { at: [E + 2.6, 1.6, -1.9] });
  for (const x of [1.3, 3.9]) ink.box(0.16, 0.9, 0.7, C.ink, { at: [E + x, 0.45, -1.5], line: 0 });
  ink.box(2.1, 2.5, 0.14, C.woodDark, { at: [E - 1.3, 1.3, -1.1], turn: [-0.14, 0.12, 0] });
  const board = sheet(1.8, 2.15, (c, w, h) => {
    c.fillStyle = C.leafDark;
    c.fillRect(0, 0, w, h);
    c.fillStyle = C.cream;
    c.textAlign = 'center';
    c.font = font(0.5, 'Agbalumo', 400);
    c.fillText('Roti', w / 2, 0.78);
    c.fillText('habis', w / 2, 1.26);
    c.font = font(0.2, 'Gantari', 600);
    c.fillText('Sampai besok pagi', w / 2, 1.72);
  });
  board.position.set(E - 1.28, 1.34, -1.0);
  board.rotation.set(-0.14, 0.12, 0);
  world.add(board);

  world.add(ink.build(), shelfOf(breads));
  const moon = new THREE.Mesh(new THREE.CircleGeometry(0.8, 40), new THREE.MeshBasicMaterial({ color: C.cream }));
  moon.position.set(E + 1.7, 6.9, -7);
  world.add(moon);

  const ease = (t: number) => 1 - (1 - t) ** 3;
  const near = (p: number, shot: number, reach = 0.42) => THREE.MathUtils.clamp(1 - (Math.abs(p - shot) - 0.12) / reach, 0, 1);

  return {
    world,
    moon,
    /** `p` is the scroll position in shots, `minutes` the time of day the reader is at. */
    update(p: number, minutes: number) {
      hands.minute.rotation.z = -((minutes % 60) / 60) * Math.PI * 2;
      hands.hour.rotation.z = -((minutes % 720) / 720) * Math.PI * 2;

      const photo = ease(near(p, 2));
      for (const { g, sx, sy } of corners) g.position.set(sx * THREE.MathUtils.lerp(3.9, 2.75, photo), sy * THREE.MathUtils.lerp(3.2, 1.85, photo), 0);
      finder.visible = photo > 0.02;
      tag.scale.setScalar(Math.max(0.001, ease(THREE.MathUtils.clamp((photo - 0.55) / 0.45, 0, 1))));

      // The stamp comes down from the reader's side.
      const acc = near(p, 3, 0.3);
      stamp.visible = acc > 0.45;
      const down = ease(THREE.MathUtils.clamp((acc - 0.45) / 0.5, 0, 1));
      stamp.scale.setScalar(THREE.MathUtils.lerp(2, 1, down));
      stamp.position.z = THREE.MathUtils.lerp(0.6, -0.9, down);
      stamp.rotation.z = THREE.MathUtils.lerp(-0.45, -0.13, down);

      const open = ease(near(p, 4));
      for (const b of boxes) if (b.opens) {
        b.cover.position.set(-0.32 * open, 0.72 + 0.42 * open, 0);
        b.cover.rotation.z = 0.62 * open;
      }
    },
  };
}
