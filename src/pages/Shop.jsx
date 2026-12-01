import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, friendly } from '../api.js';
import { Voucher } from '../components/Voucher.jsx';


const fromParams = (p) => ({
  q: p.get('q') || '',
  categoryId: p.get('categoryId') || '',
  sort: p.get('sort') || 'newest',
  min: p.get('min') || '',
  max: p.get('max') || '',
});


export default function Shop() {
  const [params, setParams] = useSearchParams();
  const qs = params.toString();
  const [cats, setCats] = useState([]);
  const [res, setRes] = useState({ data: [], meta: { total: 0, page: 1, limit: 12 } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(() => fromParams(new URLSearchParams(qs)));
  const page = Number(new URLSearchParams(qs).get('page') || 1);

  // Keep the filter boxes in step with the URL (Back button, pager, shortcuts).
  useEffect(() => { setForm(fromParams(new URLSearchParams(qs))); }, [qs]);

  useEffect(() => { api('/categories', { auth: false }).then((r) => setCats(r.data)).catch(() => {}); }, []);

  // Fetch vouchers for the current URL. Ignore late responses from older filters.
  useEffect(() => {
    let ignore = false;
    const p = new URLSearchParams(qs);
    const q = new URLSearchParams({ page: p.get('page') || '1', limit: '12', sort: p.get('sort') || 'newest' });
    if (p.get('q')) q.set('q', p.get('q'));
    if (p.get('categoryId')) q.set('categoryId', p.get('categoryId'));
    if (p.get('min')) q.set('minPrice', String(Math.round(Number(p.get('min')) * 100)));
    if (p.get('max')) q.set('maxPrice', String(Math.round(Number(p.get('max')) * 100)));
    setLoading(true);
    setError('');
    api(`/products?${q}`, { auth: false })
      .then((r) => { if (!ignore) setRes(r); })
      .catch((e) => { if (!ignore) setError(friendly(e)); })
      .finally(() => { if (!ignore) setLoading(false); });
    return () => { ignore = true; };
  }, [qs]);

  const apply = (e) => {
    e.preventDefault();
    if (form.min && form.max && Number(form.min) > Number(form.max)) {
      setError('The lowest price cannot be higher than the highest price.');
      return;
    }
    const next = {};
    Object.entries({ ...form, q: form.q.trim() }).forEach(([k, v]) => { if (v) next[k] = v; });
    setParams(next);
  };

  const go = (p) => {
    const n = Object.fromEntries(new URLSearchParams(qs));
    n.page = String(p);
    setParams(n);
  };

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