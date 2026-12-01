import { useState } from 'react';
import { api, friendly } from '../api.js';
import { Voucher } from '../components/Voucher.jsx';

const EXAMPLES = ['game credits under ₱500', '₱50 mobile load', 'a streaming card for one month'];

export default function Finder() {
  const [query, setQuery] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const aiWorked = result?.aiAssisted === true && result.source === 'ai' && result.products.length > 0;

  const ask = async (text) => {
    const q = (text ?? query).trim();
    if (q.length < 3) { setError('Tell us a little more, for example what you want to top up and your budget.'); return; }
    setBusy(true); setError(''); setResult(null);
    try { setResult((await api('/ai/topup-finder', { method: 'POST', body: { query: q } })).data); }
    catch (e) { setError(friendly(e)); } finally { setBusy(false); }
  };

  return (
    <div className="wrap" style={{ paddingBottom: '5rem' }}>
      <div className="page-title">
        <h1>Top-up finder</h1>
        <p className="muted" style={{ maxWidth: '38rem' }}>Describe what you want to top up and what you want to spend. We search the vouchers that are really in stock and rank the best matches.</p>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); ask(); }} style={{ maxWidth: '44rem' }}>
        <div className="field">
          <label htmlFor="q">What do you need?</label>
          <input id="q" className="input" maxLength={300} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="For example: game credits under ₱500" />
        </div>
        <div className="row" style={{ alignItems: 'center' }}>
          <button className="btn" disabled={busy} style={{ flex: '0 0 auto' }}>{busy ? 'Searching…' : 'Find vouchers'}</button>
          {EXAMPLES.map((x) => <button type="button" key={x} className="btn btn-ghost btn-small" style={{ flex: '0 0 auto' }} onClick={() => { setQuery(x); ask(x); }}>{x}</button>)}
        </div>
      </form>

      {error && <p className="note error" style={{ marginTop: '1.5rem' }} role="alert">{error}</p>}
      {result && (
        <section style={{ marginTop: '2.5rem' }}>
          {result.summary && <p style={{ fontFamily: 'var(--display)', fontSize: '1.4rem', maxWidth: '44rem' }}>{result.summary}</p>}
          {(aiWorked || result.aiAssisted === false) && (
            <p className="muted small">
              {aiWorked ? 'Matched with AI. Names, prices and stock come from our catalogue, not from the AI.' : 'Matched by keyword search. Names, prices and stock come from our catalogue.'}
            </p>
          )}
          {result.products.length === 0 ? (
            <div className="empty"><h3>Nothing in stock matches that</h3><p className="muted">Try a higher budget or a different kind of voucher.</p></div>
          ) : (
            <div className="grid" style={{ marginTop: '1.5rem' }}>
              {result.products.map((p) => (
                <div key={p.id}>
                  <Voucher product={p} to={`/product/${p.id}`} />
                  {p.reason && <p className="muted small" style={{ marginTop: '0.9rem' }}>{p.reason}</p>}
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
