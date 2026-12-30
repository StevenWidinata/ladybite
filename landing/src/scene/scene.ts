import * as THREE from 'three';

import { breadShape, KINDS } from './breads';
import { C, draw } from './ink';
import { PakKum } from './kum';
import { buildWorld } from './world';

const { clamp, damp, lerp, smoothstep } = THREE.MathUtils;

/** `x` is the middle of the picture and `wait` where he stands. The second pair is for phones, where the text sits above the shop. */
type Shot = { x: number; wait: number; tallX: number; tallWait: number; /** Side of the text on wide screens, and where it ends, from the middle. */ text: [-1 | 1, number] };
const SHOTS: Shot[] = [
  { x: 0.4, wait: 1.7, tallX: 3.3, tallWait: 4.6, text: [-1, 0.6] },
  { x: 18, wait: 16.6, tallX: 20.6, tallWait: 19.4, text: [-1, 2.4] },
  { x: 34.9, wait: 37.4, tallX: 30.6, tallWait: 31.8, text: [1, 2.3] },
  { x: 52.8, wait: 51.6, tallX: 55.6, tallWait: 56.9, text: [-1, 2.2] },
  { x: 68.4, wait: 70.2, tallX: 65, tallWait: 66.6, text: [1, 2.3] },
  { x: 86.6, wait: 85.4, tallX: 88.4, tallWait: 90, text: [-1, 2] },
];

type Options = {
  canvas: HTMLCanvasElement;
  still: boolean;
  /** Scroll position in shots, and the time of day there. */
  progress: () => number;
  minutes: (p: number) => number;
  onSaved: () => void;
};

type Dropped = { mesh: THREE.Group; fall: number; taken: number; spin: number };

export function startScene({ canvas, still, progress, minutes, onSaved }: Options) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const coarse = matchMedia('(pointer: coarse)').matches;
  let ratio = Math.min(devicePixelRatio, coarse ? 1.5 : 1.75);
  renderer.setPixelRatio(ratio);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(C.night);
  const camera = new THREE.PerspectiveCamera(34, 1, 0.5, 60);
  const { world, moon, update } = buildWorld();
  const kum = new PakKum();
  scene.add(world, kum.root);

  let tall = false;
  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    tall = w / h < 0.85;
    moon.visible = !tall; // the buttons are there on phones
  };
  resize();
  addEventListener('resize', resize);

  /* ---------- Where the reader points ---------- */
  const mouse = new THREE.Vector2();
  let pointing = false;
  /** How far the footer has pushed the street up, in pixels. */
  let lifted = 0;
  const lift = (px: number) => {
    if (px === lifted) return;
    lifted = px;
    canvas.style.transform = px ? `translateY(${-px}px)` : '';
  };
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    mouse.set((e.clientX / innerWidth) * 2 - 1, 1 - ((e.clientY + lifted) / innerHeight) * 2);
    pointing = true;
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => (pointing = false));

  const ray = new THREE.Raycaster();
  const hit = new THREE.Vector3();
  const NEAR = 3.6;
  const FAR = -0.1;
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const back = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  /** The place on the floor under the pointer. Above the floor, only left and right count. */
  const floorUnder = (at: THREE.Vector2, out: THREE.Vector3) => {
    ray.setFromCamera(at, camera);
    const onFloor = ray.ray.intersectPlane(ground, hit);
    if (!onFloor || hit.z < FAR) ray.ray.intersectPlane(back, hit);
    const half = halfWidth() - 0.7;
    return out.set(clamp(hit.x, camera.position.x - half, camera.position.x + half), 0, clamp(hit.z, FAR, tall ? 1 : NEAR));
  };
  /** While somebody reads, he keeps out of the text: beside it, or low in front when the pointer is on the floor there. */
  const besideText = (shot: Shot, resting: boolean) => {
    if (tall || !resting) return;
    const [side, edge] = shot.text;
    const limit = shot.x + side * edge;
    if ((goal.x - limit) * side <= 0) return;
    if (goal.z > 2) goal.z = NEAR;
    else goal.x = limit;
  };
  /** The bread button covers the lower left corner, so he stops beside it. */
  const besideButton = () => {
    if (tall) return;
    const bar = document.querySelector('#main-roti')!.getBoundingClientRect();
    if (!bar.width || bar.left > innerWidth / 2) return;
    const edge = ((bar.right + innerHeight * 0.13) / innerWidth) * 2 - 1;
    const depth = camera.position.z - goal.z;
    goal.x = Math.max(goal.x, camera.position.x + edge * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect * depth);
  };
  const halfWidth = () => Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * (camera.position.z - 1.5) * camera.aspect;

  /* ---------- Bread to rescue ---------- */
  const dropped: Dropped[] = [];
  let next = 0;
  const drop = (at?: THREE.Vector2) => {
    if (dropped.filter((d) => d.taken < 0).length >= 6) return;
    const spot = new THREE.Vector3();
    if (at) floorUnder(at, spot);
    else {
      const half = Math.min(halfWidth() - 1, 5);
      const side = kum.at.x > camera.position.x ? -1 : 1;
      spot.set(camera.position.x + side * half * (0.35 + Math.random() * 0.6), 0, 0.6 + Math.random() * 2.2);
    }
    const mesh = draw(breadShape(KINDS[next++ % KINDS.length]));
    mesh.scale.setScalar(1.5);
    mesh.position.copy(spot);
    scene.add(mesh);
    dropped.push({ mesh, fall: still ? 0 : 5, taken: -1, spin: Math.random() * 3 });
  };

  addEventListener('click', (e) => {
    const on = e.target as Element;
    if (still || on.closest('a, button, header, footer, .kertas') || getSelection()?.toString()) return;
    drop(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - ((e.clientY + lifted) / innerHeight) * 2));
  });

  /* ---------- Camera ---------- */
  let p = progress();
  let cx = 0;
  const aim = (dt: number) => {
    const to = progress();
    p = still ? Math.round(to) : damp(p, to, 5.5, dt);
    const i = Math.min(Math.floor(p), SHOTS.length - 2);
    // Rests at each room and travels while the text is off screen.
    const f = smoothstep(p - i, 0.2, 0.8);
    const key = tall ? 'tallX' : 'x';
    cx = lerp(SHOTS[i][key], SHOTS[i + 1][key], f);
    const drift = still || !pointing ? 0 : mouse.x * 0.35;
    // Wide windows see more to the sides, so narrow ones step back.
    const z = tall ? 23.3 * Math.max(1, 740 / canvas.clientHeight) : clamp(15.2 * (1.72 / camera.aspect), 13.6, 21);
    camera.position.set(cx + drift, tall ? 6.4 : 3.7, z);
    camera.lookAt(cx + drift * 0.6, tall ? 5.62 : 3.05, 0);
    camera.updateMatrixWorld();
    return i + f;
  };
  aim(0);
  const waitAt = (shot: Shot) => (tall ? shot.tallWait : shot.wait);
  kum.put(waitAt(SHOTS[Math.round(p)]), tall ? 0.6 : 1.6);

  /* ---------- Loop ---------- */
  const goal = new THREE.Vector3();
  const look = new THREE.Vector3();
  let time = 0;
  let last = 0;
  let slow = 0;
  const frame = (now: number) => {
    const dt = Math.min((now - last) / 1000 || 0.016, 0.05);
    last = now;
    time += dt;
    const at = aim(dt);

    const shot = SHOTS[Math.round(at)];
    const target = dropped.find((d) => d.taken < 0);
    look.set(camera.position.x, 2, camera.position.z);
    if (still) {
      kum.put(waitAt(shot), tall ? 0.6 : 1.6);
      goal.copy(kum.at);
    } else {
      const half = halfWidth() - 0.7;
      if (target) goal.set(target.mesh.position.x, 0, target.mesh.position.z);
      else if (pointing) {
        floorUnder(mouse, goal);
        besideText(shot, Math.abs(progress() - Math.round(at)) < 0.32);
        besideButton();
      }
      else goal.set(clamp(waitAt(shot), camera.position.x - half, camera.position.x + half), 0, tall ? 0.6 : 1.6);
      if (target) look.set(goal.x, 0.5, goal.z);
      else if (pointing) {
        ray.setFromCamera(mouse, camera);
        ray.ray.at(camera.position.z - 4, look);
      }
    }
    // How far outside the picture he is: that is when he panics and sprints.
    const behind = Math.max(0, Math.abs(kum.at.x - camera.position.x) - halfWidth() * 0.75);
    kum.update(dt, time, goal, look, still ? 0 : clamp(behind / 3, 0, 1), still);

    for (let k = dropped.length - 1; k >= 0; k--) {
      const d = dropped[k];
      if (d.taken < 0) {
        d.fall = Math.max(0, d.fall - dt * (4 + (5 - d.fall) * 5));
        d.mesh.position.y = d.fall;
        d.mesh.rotation.y = d.spin + d.fall;
        if (d.fall < 0.4 && Math.hypot(d.mesh.position.x - kum.at.x, d.mesh.position.z - kum.at.z) < 0.75) {
          d.taken = 0;
          kum.cheer();
          onSaved();
        }
      } else {
        d.taken += dt / 0.55;
        const t = Math.min(1, d.taken);
        d.mesh.position.set(lerp(d.mesh.position.x, kum.at.x, 0.2), 0.4 + 3.4 * Math.sin(t * 2.2), lerp(d.mesh.position.z, kum.at.z + 0.2, 0.2));
        d.mesh.scale.setScalar(1.5 * (1 - t ** 4) + 0.001);
        if (t === 1) {
          scene.remove(d.mesh);
          dropped.splice(k, 1);
        }
      }
    }

    update(at, minutes(p));
    renderer.render(scene, camera);

    // A slow device gets fewer pixels instead of fewer frames.
    slow = dt > 0.026 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 40 && ratio > 0.8) {
      ratio = Math.max(0.8, ratio * 0.8);
      renderer.setPixelRatio(ratio);
      resize();
      slow = 0;
    }
  };
  let paused = false;
  const run = () => renderer.setAnimationLoop(document.hidden || paused ? null : frame);
  document.addEventListener('visibilitychange', run);
  run();

  const pause = (on: boolean) => {
    if (on === paused) return;
    paused = on;
    run();
  };

  return { drop: () => drop(), pause, lift, info: () => ({ ...renderer.info.render, ratio, x: kum.at.x, speed: kum.speed, camera: camera.position.x }) };
}
