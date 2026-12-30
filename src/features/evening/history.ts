/** Finished evenings and what they add up to. */
import type { BreadIcon } from './breads.ts';
import { sum } from './rules.ts';

export type NightBread = { id: string; name: string; icon: BreadIcon; made: number; /** Baked but not going to sell. */ over: number };
/** `sold + donated + wasted` is always `atRisk`. */
export type Night = {
  /** Local date, like 2026-12-30. */
  date: string;
  counted: number;
  atRisk: number;
  sold: number;
  donated: number;
  wasted: number;
  revenue: number;
  /** Part of `sold` that came from the demo's made-up buyers. */
  simulated: number;
  breads: NightBread[];
};

export const MAX_NIGHTS = 60;
const ADVICE_NIGHTS = 7;

/**
 * Espinoza-Orias, Stichnothe & Azapagic (2011), "The carbon footprint of bread",
 * doi.org/10.1007/s11367-011-0271-0: 977 to 1,244 g CO2e for a loaf of 800 g.
 * The lowest number is used, so the estimate stays careful.
 */
export const CO2 = { gramsPerLoaf: 977, loafGrams: 800, breadGrams: 60 } as const;
export const co2Grams = (breads: number) => (breads * CO2.breadGrams * CO2.gramsPerLoaf) / CO2.loafGrams;
export const co2Text = (breads: number) => {
  const grams = co2Grams(breads);
  return grams < 1000 ? `${Math.round(grams)} g` : `${(grams / 1000).toFixed(1).replace('.', ',')} kg`;
};

export function totals(nights: Night[]) {
  const sold = sum(nights, (n) => n.sold);
  const donated = sum(nights, (n) => n.donated);
  return {
    sold,
    donated,
    saved: sold + donated,
    wasted: sum(nights, (n) => n.wasted),
    revenue: sum(nights, (n) => n.revenue),
    simulated: sum(nights, (n) => n.simulated),
  };
}

/** Careful on purpose: takes off 60% of the usual surplus of the last week, so shelves do not run empty. */
export function suggestMade(nights: Night[], id: string) {
  const recent = nights.flatMap((n) => n.breads.filter((b) => b.id === id)).slice(-ADVICE_NIGHTS);
  if (!recent.length) return null;
  return Math.max(0, Math.round((sum(recent, (b) => b.made) - sum(recent, (b) => b.over) * 0.6) / recent.length));
}

const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export function isoDate(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function dateText(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${days[new Date(y, m - 1, d).getDay()]}, ${d} ${months[m - 1]}`;
}

const sample = (date: string, sold: number, donated: number, wasted: number, revenue: number, over: [number, number, number, number]): Night => {
  const atRisk = sold + donated + wasted;
  return {
    date, sold, donated, wasted, revenue, atRisk, counted: atRisk + 8, simulated: 0,
    breads: [
      { id: 'sobek', name: 'Roti sobek', icon: 'sobek', made: 20, over: over[0] },
      { id: 'croissant', name: 'Croissant', icon: 'croissant', made: 24, over: over[1] },
      { id: 'donat', name: 'Donat', icon: 'donat', made: 30, over: over[2] },
      { id: 'cokelat', name: 'Roti cokelat', icon: 'cokelat', made: 24, over: over[3] },
    ],
  };
};

/** Made up, and always shown as such. Never mixed with real evenings. */
export const SAMPLE_NIGHTS: Night[] = [
  sample('2026-12-21', 6, 0, 9, 65000, [4, 5, 3, 3]),
  sample('2026-12-22', 9, 5, 2, 97500, [4, 6, 3, 3]),
  sample('2026-12-23', 12, 3, 0, 130000, [3, 6, 4, 2]),
  sample('2026-12-26', 9, 9, 3, 97500, [6, 7, 4, 4]),
  sample('2026-12-27', 12, 6, 0, 130000, [5, 6, 4, 3]),
  sample('2026-12-28', 9, 4, 0, 97500, [3, 5, 2, 3]),
];
