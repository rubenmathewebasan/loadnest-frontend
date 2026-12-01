import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, friendly } from '../api.js';
import { Voucher } from '../components/Voucher.jsx';

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const [cats, setCats] = useState([]);
  const [res, setRes] = useState({ data: [], meta: { total: 0, page: 1, limit: 12 } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    q: params.get('q') || '', categoryId: params.get('categoryId') || '', sort: params.get('sort') || 'newest',
    min: params.get('min') || '', max: params.get('max') || '',
  });
  const page = Number(params.get('page') || 1);

  useEffect(() => { api('/categories', { auth: false }).then((r) => setCats(r.data)).catch(() => {}); }, []);

  useEffect(() => {
    const qs = new URLSearchParams({ page: String(page), limit: '12', sort: params.get('sort') || 'newest' });
    if (params.get('q')) qs.set('q', params.get('q'));
    if (params.get('categoryId')) qs.set('categoryId', params.get('categoryId'));
    if (params.get('min')) qs.set('minPrice', String(Math.round(Number(params.get('min')) * 100)));
    if (params.get('max')) qs.set('maxPrice', String(Math.round(Number(params.get('max')) * 100)));
    setLoading(true); setError('');
    api(`/products?${qs}`, { auth: false }).then(setRes).catch((e) => setError(friendly(e))).finally(() => setLoading(false));
  }, [params, page]);

  const apply = (e) => {
    e.preventDefault();
    const next = {};
    Object.entries(form).forEach(([k, v]) => { if (v) next[k] = v; });
    setParams(next);
  };
  const go = (p) => { const n = Object.fromEntries(params); n.page = String(p); setParams(n); };
  const pages = Math.max(1, Math.ceil(res.meta.total / res.meta.limit));
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="wrap">
      <div className="page-title"><h1>Vouchers</h1><p className="muted">Every price is in Philippine pesos. Stock is the number of unsold codes.</p></div>
      <div className="shop-layout">
        <form className="filters" onSubmit={apply}>
          <div className="field"><label htmlFor="q">Search</label><input id="q" className="input" value={form.q} onChange={set('q')} placeholder="Name or brand" /></div>
          <div className="field"><label htmlFor="cat">Kind</label>
            <select id="cat" className="input" value={form.categoryId} onChange={set('categoryId')}>
              <option value="">All kinds</option>
              {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="row">
            <div className="field"><label htmlFor="min">Lowest price (₱)</label><input id="min" type="number" min="0" className="input" value={form.min} onChange={set('min')} /></div>
            <div className="field"><label htmlFor="max">Highest price (₱)</label><input id="max" type="number" min="0" className="input" value={form.max} onChange={set('max')} /></div>
          </div>
          <div className="field"><label htmlFor="sort">Sort by</label>
            <select id="sort" className="input" value={form.sort} onChange={set('sort')}>
              <option value="newest">Newest first</option>
              <option value="price_asc">Price, low to high</option>
              <option value="price_desc">Price, high to low</option>
            </select>
          </div>
          <button className="btn" style={{ width: '100%' }}>Show vouchers</button>
        </form>

        <section>
          {error && <p className="note error">{error}</p>}
          {loading ? <p className="loading">Loading vouchers…</p> : res.data.length === 0 ? (
            <div className="empty"><h3>No vouchers match that search</h3><p className="muted">Try a different name, or clear the price range.</p></div>
          ) : (
            <div className="grid">{res.data.map((p) => <Voucher key={p.id} product={p} to={`/product/${p.id}`} />)}</div>
          )}
          {pages > 1 && (
            <div className="pager">
              <button className="btn btn-ghost btn-small" disabled={page <= 1} onClick={() => go(page - 1)}>Previous</button>
              <span className="muted">Page {page} of {pages}</span>
              <button className="btn btn-ghost btn-small" disabled={page >= pages} onClick={() => go(page + 1)}>Next</button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
