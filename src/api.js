// All API calls go through here. The token lives in localStorage and is sent as a Bearer header.
const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1').replace(/\/$/, '');
const KEY = 'loadnest.token';

// Fired on window when a signed-in request is rejected (token expired or revoked).
export const SIGNED_OUT_EVENT = 'loadnest:signed-out';


export const tokenStore = {
  get() { try { return localStorage.getItem(KEY); } catch { return null; } },
  set(t) { try { if (t) localStorage.setItem(KEY, t); else localStorage.removeItem(KEY); } catch { /* storage unavailable */ } },
};


export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}


export async function api(path, { method = 'GET', body, headers = {}, auth = true } = {}) {
  const h = { ...headers };
  if (body !== undefined) h['Content-Type'] = 'application/json';
  const token = tokenStore.get();
  if (auth && token) h.Authorization = `Bearer ${token}`;
  let res;
  try {
    res = await fetch(BASE + path, { method, headers: h, body: body !== undefined ? JSON.stringify(body) : undefined });
  } catch {
    throw new ApiError(0, 'NETWORK', 'Cannot reach the server. If it was idle, wait a minute and try again.');
  }
  if (res.status === 204) return { data: null };
  let json = null;
  try { json = await res.json(); } catch { /* not JSON */ }
  if (res.status === 401 && auth && token) window.dispatchEvent(new Event(SIGNED_OUT_EVENT));
  if (!res.ok || !json || json.success === false) {
    const e = (json && json.error) || {};
    throw new ApiError(res.status, e.code || 'ERROR', e.message || 'Something went wrong. Please try again.', e.details);
  }
  return json;
}


export const peso = (cents) =>
  new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format((cents || 0) / 100);


export const manila = (iso) =>
  new Date(iso).toLocaleString('en-PH', { timeZone: 'Asia/Manila', dateStyle: 'medium', timeStyle: 'short' });


// Turns an API error into a sentence a customer can act on.
export function friendly(err) {
  const d = err.details || {};
  switch (err.code) {
    case 'OUT_OF_STOCK': return 'Someone else just bought the last one. Pick another voucher.';
    case 'INSUFFICIENT_STOCK': return typeof d.available === 'number' ? `Only ${d.available} left in stock.` : err.message;
    case 'DAILY_LIMIT_REACHED': {
      const when = d.resetsAt ? manila(d.resetsAt) : 'midnight (Manila time)';
      const category = typeof d.category === 'string' && d.category ? ` for ${d.category}` : '';
      const limit = Number.isFinite(d.limit) ? ` The limit is ${d.limit} per day.` : '';
      const purchases = Number.isFinite(d.alreadyBought) && Number.isFinite(d.requested)
        ? ` You have already purchased ${d.alreadyBought} today and requested ${d.requested} more.`
        : '';
      return `Daily purchase limit reached${category}.${limit}${purchases} You can purchase again after ${when}.`;
    }
    case 'RATE_LIMITED': return 'Too many attempts. Wait a minute and try again.';
    case 'INVALID_CREDENTIALS': return 'That email and password do not match.';
    case 'EMAIL_TAKEN': return 'An account with that email already exists. Sign in instead.';
    case 'VALIDATION_ERROR':
      return Array.isArray(err.details) && err.details.length
        ? err.details.map((x) => `${x.field || x.path || 'field'}: ${x.message}`).join('. ')
        : err.message;
    default: return err.message;
  }
}


export const newKey = () => (crypto.randomUUID ? crypto.randomUUID() : `k-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);