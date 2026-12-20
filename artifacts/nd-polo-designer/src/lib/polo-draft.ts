export const DRAFT_VERSION = 2;
const KEY = 'nd-polo-draft';

export const POLO_COLORS = ['white', 'royal-blue', 'navy', 'forest-green', 'gold', 'black', 'red', 'maroon', 'sky-blue', 'purple', 'charcoal', 'cream'] as const;
export const THREAD_COLORS = ['gold', 'white', 'navy', 'green'] as const;
export const PURCHASABLE_COLORS = ['black', 'red', 'white', 'gold', 'maroon'] as const;
export const SIZES = ['S', 'M', 'L', 'XL', 'XXL', 'XXXL', 'XXXXL'] as const;

export type PoloColor = (typeof POLO_COLORS)[number];
export type ThreadColor = (typeof THREAD_COLORS)[number];
export type Size = (typeof SIZES)[number];

export type Draft = {
  name: string;
  email: string;
  poloColor: PoloColor;
  embroideryText: string;
  threadColor: ThreadColor;
  notes: string;
  view: 'front' | 'back';
  size: Size | '';
  quantity: number;
};

export const emptyDraft: Draft = { name: '', email: '', poloColor: 'white', embroideryText: '', threadColor: 'gold', notes: '', view: 'front', size: '', quantity: 1 };

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function str(v: unknown, max: number): v is string {
  return typeof v === 'string' && v.length <= max;
}

/** Runtime validation: any tampered/unknown field rejects the whole draft. */
export function parseDraft(raw: unknown): Draft | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  if (o.v !== DRAFT_VERSION) return null;
  const d = o.d as Record<string, unknown> | undefined;
  if (!d || typeof d !== 'object') return null;
  if (!str(d.name, 100) || !str(d.email, 254) || !str(d.embroideryText, 24) || !str(d.notes, 1000)) return null;
  if (!POLO_COLORS.includes(d.poloColor as PoloColor)) return null;
  if (!THREAD_COLORS.includes(d.threadColor as ThreadColor)) return null;
  if (d.view !== 'front' && d.view !== 'back') return null;
  if (d.size !== '' && !SIZES.includes(d.size as Size)) return null;
  if (typeof d.quantity !== 'number' || !Number.isInteger(d.quantity) || d.quantity < 1 || d.quantity > 50) return null;
  return {
    name: d.name, email: d.email, poloColor: d.poloColor as PoloColor, embroideryText: d.embroideryText,
    threadColor: d.threadColor as ThreadColor, notes: d.notes, view: d.view, size: d.size as Size | '', quantity: d.quantity,
  };
}

export function loadDraft(): Draft | null {
  try {
    const raw = window.sessionStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = parseDraft(JSON.parse(raw));
    if (!parsed) window.sessionStorage.removeItem(KEY);
    return parsed;
  } catch {
    try { window.sessionStorage.removeItem(KEY); } catch { /* storage unavailable */ }
    return null;
  }
}

/** Returns true only if the draft was written and reads back identically. */
export function saveDraft(d: Draft): boolean {
  try {
    const payload = JSON.stringify({ v: DRAFT_VERSION, d });
    window.sessionStorage.setItem(KEY, payload);
    return window.sessionStorage.getItem(KEY) === payload;
  } catch {
    return false;
  }
}

export function clearDraft() {
  try { window.sessionStorage.removeItem(KEY); } catch { /* ignore */ }
}

export function isSafeCheckoutUrl(url: string): boolean {
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:' || u.username || u.password || u.port) return false;
    const h = u.hostname.toLowerCase();
    return h === 'shopify.com' || h.endsWith('.shopify.com') || h.endsWith('.myshopify.com');
  } catch {
    return false;
  }
}

export function navigateSameTab(url: string) {
  try {
    if (window.top && window.top !== window.self) {
      window.top.location.href = url;
      return;
    }
  } catch { /* cross-origin top: fall through */ }
  window.location.assign(url);
}

export function formatMoney(amount: string | number, currency: string) {
  const n = typeof amount === 'number' ? amount : Number(amount);
  if (!Number.isFinite(n)) return '';
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(n);
  } catch {
    return `${n.toFixed(2)} ${currency}`;
  }
}
