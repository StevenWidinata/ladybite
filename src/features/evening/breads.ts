/**
 * Every bread drawing the owner can pick, and the words that point to it.
 *
 * Shape words say what the bread looks like and count strongly. Taste words say
 * what is in it and count a little, so "Roti sobek isi keju" still gets the
 * sobek drawing. The same words drive Pak Kum's guess and the owner's search.
 */
import type { InkName } from '../../components/ink-art.ts';

export type BreadGroup = 'Roti' | 'Isi dan asin' | 'Pastry' | 'Kue dan manis' | 'Kue tradisional';
type Bread = { id: InkName; name: string; group: BreadGroup; shape: readonly string[]; taste: readonly string[] };

export const breads = [
  { id: 'sobek', name: 'Roti sobek', group: 'Roti', shape: ['sobek', 'pull apart', 'roti sisir', 'sisir'], taste: [] },
  { id: 'cokelat', name: 'Roti cokelat', group: 'Roti', shape: [], taste: ['cokelat', 'coklat', 'chocolate', 'choco', 'meses', 'mises'] },
  { id: 'polos', name: 'Roti polos', group: 'Roti', shape: ['polos', 'bun', 'roti manis', 'roti susu', 'milk bun'], taste: ['susu', 'milk', 'mentega'] },
  { id: 'tawar', name: 'Roti tawar', group: 'Roti', shape: ['tawar', 'toast', 'loaf', 'roti putih', 'shokupan'], taste: ['gandum', 'whole wheat'] },
  { id: 'keju', name: 'Roti keju', group: 'Roti', shape: [], taste: ['keju', 'cheese', 'cheddar', 'parmesan'] },
  { id: 'gulung', name: 'Roti gulung', group: 'Roti', shape: ['gulung', 'gulungan', 'roll', 'swirl', 'cinnamon roll', 'bolu gulung'], taste: ['kayu manis', 'cinnamon'] },
  { id: 'panjang', name: 'Roti panjang', group: 'Roti', shape: ['panjang', 'baguette', 'bagette', 'roti prancis', 'french bread'], taste: ['bawang putih', 'garlic'] },
  { id: 'kopi', name: 'Roti kopi', group: 'Roti', shape: ['roti boy', 'roti o', 'mexican bun'], taste: ['kopi', 'coffee', 'mocha', 'moka'] },
  { id: 'bakpao', name: 'Bakpao', group: 'Roti', shape: ['bakpao', 'bapao', 'bao', 'kukus', 'steamed bun'], taste: ['ayam', 'kacang merah'] },
  { id: 'burger', name: 'Roti burger', group: 'Roti', shape: ['burger', 'hamburger'], taste: ['wijen', 'sesame', 'daging', 'patty'] },
  { id: 'bagel', name: 'Bagel', group: 'Roti', shape: ['bagel', 'begel'], taste: ['cream cheese'] },
  { id: 'pretzel', name: 'Pretzel', group: 'Roti', shape: ['pretzel', 'prezel', 'simpul'], taste: ['garam', 'salt'] },
  { id: 'sourdough', name: 'Sourdough', group: 'Roti', shape: ['sourdough', 'boule', 'artisan', 'ragi alami'], taste: [] },
  { id: 'focaccia', name: 'Focaccia', group: 'Roti', shape: ['focaccia', 'fokacha'], taste: ['rosemary', 'zaitun', 'olive'] },
  { id: 'sosis', name: 'Roti sosis', group: 'Isi dan asin', shape: ['sosis', 'sausage', 'hotdog', 'hot dog'], taste: [] },
  { id: 'abon', name: 'Roti abon', group: 'Isi dan asin', shape: ['abon', 'floss', 'pork floss'], taste: ['abon sapi', 'abon ayam'] },
  { id: 'lapisan', name: 'Roti lapis', group: 'Isi dan asin', shape: ['roti lapis', 'sandwich', 'sandwic', 'sando', 'club'], taste: ['telur', 'tuna', 'selada', 'smoked beef'] },
  { id: 'pizza', name: 'Pizza', group: 'Isi dan asin', shape: ['pizza', 'piza'], taste: ['pepperoni', 'tomat', 'mozzarella', 'saus'] },
  { id: 'pastel', name: 'Pastel', group: 'Isi dan asin', shape: ['pastel', 'curry puff', 'panada', 'epok epok'], taste: ['kari', 'curry', 'bihun', 'sayur'] },
  { id: 'risoles', name: 'Risoles', group: 'Isi dan asin', shape: ['risoles', 'risol', 'rissoles'], taste: ['ragout', 'ragut', 'mayo', 'mayones'] },
  { id: 'kastengel', name: 'Kastengel', group: 'Isi dan asin', shape: ['kastengel', 'kaasstengels', 'cheese stick', 'stik keju'], taste: [] },
  { id: 'croissant', name: 'Croissant', group: 'Pastry', shape: ['croissant', 'kroisan', 'croisant', 'cromboloni', 'sabit'], taste: ['butter', 'almond'] },
  { id: 'danish', name: 'Danish', group: 'Pastry', shape: ['danish', 'denis'], taste: ['selai', 'jam', 'blueberry', 'stroberi', 'strawberry', 'buah'] },
  { id: 'pai', name: 'Pai susu', group: 'Pastry', shape: ['pai', 'pie', 'egg tart', 'tart susu', 'pai susu'], taste: ['custard', 'vla'] },
  { id: 'sus', name: 'Kue sus', group: 'Pastry', shape: ['kue sus', 'sus', 'choux', 'cream puff', 'soes'], taste: ['krim', 'cream', 'fla'] },
  { id: 'eclair', name: 'Eclair', group: 'Pastry', shape: ['eclair', 'ekler', 'eklair'], taste: [] },
  { id: 'tartbuah', name: 'Tart buah', group: 'Pastry', shape: ['tart buah', 'fruit tart', 'tart', 'tartlet'], taste: ['kiwi', 'anggur'] },
  { id: 'churros', name: 'Churros', group: 'Pastry', shape: ['churros', 'churro', 'curos'], taste: ['kayu manis', 'cinnamon'] },
  { id: 'waffle', name: 'Waffle', group: 'Pastry', shape: ['waffle', 'wafel', 'croffle'], taste: ['madu', 'honey', 'maple'] },
  { id: 'donat', name: 'Donat', group: 'Kue dan manis', shape: ['donat', 'donut', 'doughnut', 'bomboloni'], taste: ['glaze', 'gula halus'] },
  { id: 'bolu', name: 'Bolu', group: 'Kue dan manis', shape: ['bolu', 'sponge', 'cake', 'kue tart', 'kue ulang tahun', 'chiffon', 'tart ulang tahun'], taste: ['buttercream', 'vanila', 'vanilla'] },
  { id: 'muffin', name: 'Muffin', group: 'Kue dan manis', shape: ['muffin', 'mufin'], taste: ['choco chip', 'chocochip'] },
  { id: 'cupcake', name: 'Cupcake', group: 'Kue dan manis', shape: ['cupcake', 'cup cake', 'kapkek'], taste: ['frosting', 'sprinkle'] },
  { id: 'brownies', name: 'Brownies', group: 'Kue dan manis', shape: ['brownies', 'brownie', 'browni'], taste: ['fudgy'] },
  { id: 'kering', name: 'Kue kering', group: 'Kue dan manis', shape: ['kue kering', 'cookies', 'cookie', 'kukis', 'biskuit'], taste: [] },
  { id: 'macaron', name: 'Macaron', group: 'Kue dan manis', shape: ['macaron', 'makaron', 'macaroon'], taste: [] },
  { id: 'cheesecake', name: 'Cheesecake', group: 'Kue dan manis', shape: ['cheesecake', 'cheese cake', 'kue keju'], taste: ['basque'] },
  { id: 'onde', name: 'Onde-onde', group: 'Kue tradisional', shape: ['onde', 'onde onde', 'ondeh'], taste: ['kacang hijau'] },
  { id: 'lapis', name: 'Lapis legit', group: 'Kue tradisional', shape: ['lapis legit', 'spekkoek', 'layer cake', 'lapis surabaya', 'kue lapis'], taste: ['rempah'] },
  { id: 'bika', name: 'Bika ambon', group: 'Kue tradisional', shape: ['bika', 'bika ambon'], taste: ['nangka'] },
  { id: 'klepon', name: 'Klepon', group: 'Kue tradisional', shape: ['klepon', 'kelepon', 'onde onde pandan'], taste: ['pandan', 'gula merah', 'gula aren', 'kelapa'] },
  { id: 'dadar', name: 'Dadar gulung', group: 'Kue tradisional', shape: ['dadar', 'dadar gulung', 'kue dadar'], taste: ['unti', 'kelapa', 'pandan'] },
  { id: 'pukis', name: 'Pukis', group: 'Kue tradisional', shape: ['pukis', 'kue pukis', 'kue cubit', 'cubit'], taste: [] },
  { id: 'nastar', name: 'Nastar', group: 'Kue tradisional', shape: ['nastar'], taste: ['nanas', 'pineapple', 'selai nanas'] },
  { id: 'putri', name: 'Putri salju', group: 'Kue tradisional', shape: ['putri salju', 'snow ball', 'snowball'], taste: [] },
] as const satisfies readonly Bread[];

export type BreadIcon = (typeof breads)[number]['id'];
export const breadGroups: BreadGroup[] = ['Roti', 'Isi dan asin', 'Pastry', 'Kue dan manis', 'Kue tradisional'];

/** Lower case, letters and digits only, single spaces, padded so whole words can be found. */
const clean = (text: string) => ` ${text.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, ' ').trim()} `;
const has = (text: string, phrase: string) => text.includes(clean(phrase));

export type Guess = { icon: BreadIcon; words: string[] };

/**
 * Pak Kum's guess from the name and description. Shape words outweigh taste
 * words, and the name outweighs the description. Null when nothing matches.
 */
export function guessBread(name: string, description = ''): Guess | null {
  const inName = clean(name);
  const inText = clean(`${name} ${description}`);
  let best: (Guess & { score: number; at: number }) | null = null;
  for (const bread of breads) {
    let score = 0;
    let at = Infinity;
    const words: string[] = [];
    const count = (phrase: string, weight: number) => {
      if (!has(inText, phrase)) return;
      score += weight * (has(inName, phrase) ? 2 : 1) + clean(phrase).trim().split(' ').length;
      at = Math.min(at, inText.indexOf(clean(phrase)));
      words.push(phrase);
    };
    count(bread.name.toLowerCase(), 4);
    bread.shape.forEach((w) => count(w, 4));
    bread.taste.forEach((w) => count(w, 1));
    if (score && (!best || score > best.score || (score === best.score && at < best.at))) {
      best = { icon: bread.id, words: [...new Set(words)], score, at };
    }
  }
  return best && { icon: best.icon, words: best.words };
}

/**
 * Drawings for the owner's search box, best first. Each typed word may be the
 * start of a word, so "kej" already finds keju. A typed phrase that a bread
 * knows as a whole ("kayu manis") wins over its separate words.
 */
export function searchBreads(query: string): BreadIcon[] {
  const q = clean(query).trim();
  if (!q) return [];
  const known = (b: (typeof breads)[number]) => [b.name.toLowerCase(), ...b.shape, ...b.taste].map((w) => clean(w));
  if (q.includes(' ')) {
    const whole = breads.filter((b) => known(b).some((w) => w.includes(` ${q} `)));
    if (whole.length) return whole.map((b) => b.id);
  }
  const typed = q.split(' ').filter((w) => w.length > 1 && w !== 'roti' && w !== 'kue' && w !== 'isi');
  return breads
    .map((b) => {
      const words = known(b).flatMap((w) => w.trim().split(' '));
      const score = typed.reduce((t, w) => t + (words.some((k) => k.startsWith(w)) ? 1 : 0), 0);
      return { id: b.id, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.id);
}

/** Drawings that look close to this one, for the "Bukan ini?" row. */
export function similarBreads(icon: BreadIcon, count = 3): BreadIcon[] {
  const group = breads.find((b) => b.id === icon)?.group;
  return breads.filter((b) => b.group === group && b.id !== icon).slice(0, count).map((b) => b.id);
}

export const breadName = (icon: BreadIcon) => breads.find((b) => b.id === icon)?.name ?? 'Roti';
