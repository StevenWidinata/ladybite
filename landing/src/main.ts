import Lenis from 'lenis';

import './style.css';

const root = document.documentElement;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sections = [...document.querySelectorAll<HTMLElement>('[data-shot]')];

/* ---------- Scroll position, counted in sections ---------- */
let centers: number[] = [];
const measure = () => {
  centers = sections.map((s) => {
    const r = s.getBoundingClientRect();
    return r.top + scrollY + r.height / 2;
  });
};
measure();
new ResizeObserver(measure).observe(document.body);

function progress() {
  const half = innerHeight / 2;
  const at = scrollY + half;
  const end = root.scrollHeight - half;
  const c = centers.map((v, i) => (i === 0 ? Math.max(v, half) : Math.min(v, end)));
  if (at <= c[0]) return 0;
  for (let i = 1; i < c.length; i++) if (at < c[i]) return i - 1 + (at - c[i - 1]) / Math.max(1, c[i] - c[i - 1]);
  return c.length - 1;
}

/* ---------- One evening: every section has its time ---------- */
const CLOSING = 21 * 60;
const times = sections.map((s) => {
  const [h, m] = s.dataset.time!.split('.').map(Number);
  return h * 60 + m;
});
const minutes = (p: number) => {
  const i = Math.min(Math.floor(p), times.length - 2);
  return times[i] + (times[i + 1] - times[i]) * Math.min(1, p - i);
};
const clock = document.querySelector<HTMLElement>('#jam')!;
const rest = document.querySelector<HTMLElement>('#sisa')!;
let shown = -1;
const tick = () => {
  const now = Math.round(minutes(progress()));
  if (now === shown) return;
  shown = now;
  clock.textContent = `${Math.floor(now / 60)}.${String(now % 60).padStart(2, '0')}`;
  rest.textContent = now >= CLOSING ? 'Toko tutup' : `${CLOSING - now} menit lagi tutup`;
};
tick();
addEventListener('scroll', tick, { passive: true });

if (!still) new Lenis({ lerp: 0.1, anchors: true, autoRaf: true });

/* ---------- The 3D shop, after the text is on screen ---------- */
const canvas = document.querySelector<HTMLCanvasElement>('#toko')!;
const game = document.querySelector<HTMLElement>('#main-roti')!;
const button = game.querySelector('button')!;
const saved = game.querySelector('output')!;
let count = 0;

function canDraw() {
  try {
    return Boolean(document.createElement('canvas').getContext('webgl2'));
  } catch {
    return false;
  }
}

async function open() {
  if (!canDraw()) return root.classList.add('tanpa-3d');
  const [{ startScene }] = await Promise.all([
    import('./scene/scene'),
    // Signs in the shop are drawn with these.
    ...['400 20px Agbalumo', '400 20px Gantari', '600 20px Gantari', '700 20px Gantari'].map((f) => document.fonts.load(f)),
  ]);
  const shop = startScene({
    canvas,
    still,
    progress,
    minutes,
    onSaved: () => {
      count++;
      saved.textContent = `${count} roti selamat`;
      saved.classList.add('ada');
    },
  });
  root.classList.add('siap');
  // Under the paper nobody sees the shop, so it stops drawing. The bread button also steps aside for the text.
  const paper = document.querySelector<HTMLElement>('.kertas')!;
  const foot = document.querySelector<HTMLElement>('footer')!;
  const cover = () => {
    const r = paper.getBoundingClientRect();
    shop.pause(r.top <= 0 && r.bottom >= innerHeight);
    const rise = Math.max(0, innerHeight - foot.getBoundingClientRect().top);
    shop.lift(rise);
    game.classList.toggle('minggir', (r.top < innerHeight - 40 && r.bottom > innerHeight * 0.55) || rise > 20);
  };
  cover();
  addEventListener('scroll', cover, { passive: true });
  addEventListener('resize', cover);
  // The graphics card can drop the picture, for example when a phone runs out of memory.
  canvas.addEventListener('webglcontextlost', () => {
    root.classList.add('tanpa-3d');
    game.hidden = true;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    root.classList.remove('tanpa-3d');
    game.hidden = still;
  });
  if (!still) {
    game.hidden = false;
    button.addEventListener('click', shop.drop);
  }
  if (import.meta.env.DEV) Object.assign(window, { shop });
}
open().catch((error) => {
  console.error(error);
  root.classList.add('tanpa-3d');
});
