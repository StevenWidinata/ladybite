/** What the app and the agent server say to each other. */
import type { Choice, Rejection, Rules, Stock } from '../evening/rules.ts';

/** The shop as the agent may see it. It holds no buyer data. */
export type ShopSnapshot = {
  time: string;
  minutesLeft: number;
  /** Everything staff counted tonight. */
  counted: number;
  /** Bread that will probably be left over, or is still unsold in the running offer. */
  stock: Stock[];
  /** How many of each bread usually still sell before closing. */
  usualSales: { name: string; qty: number }[];
  rules: Rules;
  offer: { type: Choice['type']; discount: number; units: number; sold: number } | null;
  /** Plans the owner turned down tonight, oldest first. */
  rejections: Rejection[];
};

export type ToolName =
  | 'get_time_to_close' | 'get_leftovers' | 'get_brand_rules' | 'get_sales_history' | 'get_offer_status'
  | 'get_owner_feedback' | 'list_donation_partners' | 'propose_plan' | 'report_no_plan';

export const TOOL_TITLES: Record<ToolName, string> = {
  get_time_to_close: 'Cek waktu tutup',
  get_leftovers: 'Baca sisa etalase',
  get_brand_rules: 'Baca aturan toko',
  get_sales_history: 'Lihat perkiraan penjualan',
  get_offer_status: 'Cek penawaran berjalan',
  get_owner_feedback: 'Baca penolakan pemilik',
  list_donation_partners: 'Cari penerima donasi',
  propose_plan: 'Ajukan usulan',
  report_no_plan: 'Laporkan tidak ada rencana',
};

export type AgentErrorCode = 'offline' | 'setup' | 'quota' | 'busy' | 'timeout' | 'invalid';

/** One line each in the stream. */
export type AgentEvent =
  /** A tool ran. `ok` is false when the shop rules or bad input stopped it. */
  | { type: 'step'; tool: string; input: string; result: string; ok: boolean }
  /** The free quota is full for a moment and the server will try again. */
  | { type: 'wait'; seconds: number }
  | { type: 'plan'; choice: Choice; why: string }
  | { type: 'none'; why: string }
  | { type: 'error'; code: AgentErrorCode };

export type AgentClient = (shop: ShopSnapshot, signal: AbortSignal) => AsyncIterable<AgentEvent>;

/** What the photo reader gets: a small JPEG as base64 and the breads this shop sells. */
export type CountRequest = { photo: string; breads: { id: string; name: string; description?: string }[] };
export type PhotoProblem = 'dark' | 'blurry' | 'no_bread';
export type CountedBread = { id: string; count: number; sure: boolean };
export type CountAnswer =
  /** `others` is bread in the photo that the shop does not list. */
  | { type: 'counted'; breads: CountedBread[]; others: number }
  | { type: 'unreadable'; problem: PhotoProblem }
  | { type: 'error'; code: AgentErrorCode };

export type PhotoToCount = { uri: string; width: number; height: number };
export type CountClient = (photo: PhotoToCount, breads: CountRequest['breads'], signal: AbortSignal) => Promise<CountAnswer>;

export class AgentError extends Error {
  code: AgentErrorCode;
  constructor(code: AgentErrorCode) {
    super(code);
    this.code = code;
  }
}
