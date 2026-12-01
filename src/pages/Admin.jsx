import { useCallback, useEffect, useState } from 'react';
import { NavLink, Route, Routes } from 'react-router-dom';
import { api, peso, manila, friendly } from '../api.js';
import { useToast, useFail } from '../store.jsx';
import { statusLabel } from './Order.jsx';


const STATUSES = ['pending_payment', 'paid', 'completed', 'cancelled', 'expired'];


// ---------------------------------------------------------------- dashboard
function Dashboard() {
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api('/admin/dashboard').then((r) => setD(r.data)).catch((e) => setError(friendly(e))); }, []);
  if (error) return <p className="note error">{error}</p>;
  if (!d) return <p className="loading">Loading…</p>;
  const total = d.codes.available + d.codes.reserved + d.codes.sold || 1;
  return (
    <>
      <div className="stats">
        <div className="stat"><span className="muted small">Sales from paid orders</span><b>{peso(d.grossSalesCents)}</b></div>
        <div className="stat"><span className="muted small">Paid orders</span><b>{d.paidOrders}</b></div>
        <div className="stat"><span className="muted small">Awaiting payment</span><b>{d.pendingOrders}</b></div>
        <div className="stat"><span className="muted small">Payments needing review</span><b style={{ color: d.flaggedOrders ? 'var(--garnet)' : undefined }}>{d.flaggedOrders}</b></div>
      </div>
      <div className="row">
        <section className="panel">
          <h3>Voucher codes</h3>
          <div className="bar" role="img" aria-label="Codes by status">
            <i style={{ width: `${(d.codes.available / total) * 100}%`, background: 'var(--ok)' }} />
            <i style={{ width: `${(d.codes.reserved / total) * 100}%`, background: 'var(--gold)' }} />
            <i style={{ width: `${(d.codes.sold / total) * 100}%`, background: 'var(--sage)' }} />
          </div>
          <p className="muted small" style={{ margin: 0 }}>{d.codes.available} available, {d.codes.reserved} reserved for unpaid orders, {d.codes.sold} sold.</p>
        </section>
        <section className="panel">
          <h3>Running low</h3>
          {d.lowStock.length === 0 ? <p className="muted">Every voucher has healthy stock.</p> : (
            <div className="table-wrap">
              <table><tbody>{d.lowStock.map((p) => <tr key={p.id}><td>{p.name}</td><td style={{ textAlign: 'right' }}>{p.stock} left</td></tr>)}</tbody></table>
            </div>
          )}
        </section>
      </div>
    </>
  );
}


// ---------------------------------------------------------------- orders
function AdminOrders() {
  const notify = useToast();
  const fail = useFail();
  const [filter, setFilter] = useState({ status: '', flagged: false });
  const [res, setRes] = useState(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');


  const load = useCallback(() => {
    const qs = new URLSearchParams({ page: String(page), limit: '15' });
    if (filter.status) qs.set('status', filter.status);
    if (filter.flagged) qs.set('flagged', 'true');
    api(`/admin/orders?${qs}`).then(setRes).catch((e) => setError(friendly(e)));
  }, [filter, page]);
  useEffect(() => { load(); }, [load]);


  const reconcile = async (id) => {
    try { const r = await api(`/admin/orders/${id}/reconcile`, { method: 'POST' }); notify(`Checked with Maya: ${r.data.outcome}.`); load(); } catch (e) { fail(e); }
  };
  const complete = async (id) => {
    try { await api(`/admin/orders/${id}/status`, { method: 'POST', body: { status: 'completed' } }); notify('Order marked as completed.'); load(); } catch (e) { fail(e); }
  };
  const pages = res ? Math.max(1, Math.ceil(res.meta.total / res.meta.limit)) : 1;


  return (
    <>
      <div className="row" style={{ alignItems: 'end', marginBottom: '1.5rem' }}>
        <div className="field" style={{ marginBottom: 0 }}><label htmlFor="st">Status</label>
          <select id="st" className="input" value={filter.status} onChange={(e) => { setPage(1); setFilter({ ...filter, status: e.target.value }); }}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
          </select>
        </div>
        <label style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', paddingBottom: '0.8rem' }}>
          <input type="checkbox" checked={filter.flagged} onChange={(e) => { setPage(1); setFilter({ ...filter, flagged: e.target.checked }); }} /> Only payments needing review
        </label>
      </div>
      {error && <p className="note error">{error}</p>}
      {!res ? <p className="loading">Loading…</p> : res.data.length === 0 ? <div className="empty">No orders match these filters.</div> : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th><th>Placed</th><th /></tr></thead>
            <tbody>
              {res.data.map((o) => (
                <tr key={o.id}>
                  <td>{o.id.slice(0, 8)}<div className="muted small">{o.items.map((i) => `${i.name} × ${i.quantity}`).join(', ')}</div></td>
                  <td>{o.user ? o.user.email : ''}</td>
                  <td>{peso(o.totalCents)}</td>
                  <td><span className={`pill ${o.status}`}>{statusLabel(o.status)}</span>{o.flagged && <> <span className="pill flagged" title={o.flagReason || ''}>Review</span></>}</td>
                  <td className="small">{manila(o.createdAt)}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    {o.gatewayRef && o.status === 'pending_payment' && <button className="btn btn-ghost btn-small" onClick={() => reconcile(o.id)}>Check with Maya</button>}{' '}
                    {o.status === 'paid' && <button className="btn btn-small" onClick={() => complete(o.id)}>Mark completed</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {pages > 1 && (
        <div className="pager">
          <button className="btn btn-ghost btn-small" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span className="muted">Page {page} of {pages}</span>
          <button className="btn btn-ghost btn-small" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
    </>
  );
}


// ---------------------------------------------------------------- products + codes
function AdminProducts() {
  const notify = useToast();
  const fail = useFail();
  const [products, setProducts] = useState([]);
  const [cats, setCats] = useState([]);
  const [np, setNp] = useState({ sku: '', name: '', brand: '', description: '', price: '', categoryId: '' });
  const [up, setUp] = useState({ productId: '', codes: '', reason: 'Code upload' });
  const [rt, setRt] = useState({ productId: '', count: '1', reason: '' });


  const load = useCallback(() => api('/admin/products?limit=50').then((r) => setProducts(r.data)).catch(fail), []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); api('/categories').then((r) => setCats(r.data)).catch(() => {}); }, [load]);


  const create = async (e) => {
    e.preventDefault();
    try {
      await api('/admin/products', { method: 'POST', body: {
        sku: np.sku.trim(), name: np.name.trim(), brand: np.brand.trim() || undefined, description: np.description.trim() || undefined,
        priceCents: Math.round(Number(np.price) * 100), categoryId: np.categoryId, isActive: true,
      } });
      notify('Product created. Add codes to put it on sale.'); setNp({ sku: '', name: '', brand: '', description: '', price: '', categoryId: '' }); load();
    } catch (err) { fail(err); }
  };
  const upload = async (e) => {
    e.preventDefault();
    const codes = up.codes.split(/\r?\n/).map((c) => c.trim()).filter(Boolean);
    try {
      const r = await api(`/admin/products/${up.productId}/codes`, { method: 'POST', body: { codes, reason: up.reason || 'Code upload' } });
      notify(`${r.data.uploaded} codes added. ${r.data.duplicatesSkipped || 0} duplicates skipped. Stock is now ${r.data.newStock}.`);
      setUp({ ...up, codes: '' }); load();
    } catch (err) { fail(err); }
  };
  const retire = async (e) => {
    e.preventDefault();
    try {
      const r = await api(`/admin/products/${rt.productId}/stock-adjustments`, { method: 'POST', body: { delta: -Math.abs(Number(rt.count)), reason: rt.reason } });
      notify(`Stock changed from ${r.data.previousStock} to ${r.data.newStock}.`); setRt({ ...rt, reason: '' }); load();
    } catch (err) { fail(err); }
  };
  const toggle = async (p) => { try { await api(`/admin/products/${p.id}`, { method: 'PATCH', body: { isActive: !p.isActive } }); load(); } catch (e) { fail(e); } };
  const pick = (state, setState, k) => (e) => setState({ ...state, [k]: e.target.value });
  const productSelect = (state, setState) => (
    <select className="input" required value={state.productId} onChange={pick(state, setState, 'productId')}>
      <option value="">Choose a product</option>
      {products.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.stock} in stock)</option>)}
    </select>
  );


  return (
    <>
      <div className="table-wrap panel">
        <table>
          <thead><tr><th>Product</th><th>Kind</th><th>Price</th><th>Stock</th><th>Status</th><th /></tr></thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id}>
                <td>{p.name}<div className="muted small">{p.sku}</div></td>
                <td>{p.category ? p.category.name : ''}</td>
                <td>{peso(p.priceCents)}</td>
                <td>{p.stock}</td>
                <td><span className={`pill ${p.isActive ? 'paid' : 'cancelled'}`}>{p.isActive ? 'On sale' : 'Hidden'}</span></td>
                <td><button className="btn btn-ghost btn-small" onClick={() => toggle(p)}>{p.isActive ? 'Hide' : 'Show'}</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>


      <div className="row" style={{ alignItems: 'flex-start' }}>
        <form className="panel" onSubmit={upload}>
          <h3>Add voucher codes</h3>
          <p className="muted small">One code per line. Stock goes up by the number of new codes, and duplicates are skipped.</p>
          <div className="field">{productSelect(up, setUp)}</div>
          <div className="field"><textarea className="input" required value={up.codes} onChange={pick(up, setUp, 'codes')} placeholder={'DEMO-AB123-0001\nDEMO-AB123-0002'} spellCheck="false" /></div>
          <button className="btn">Add codes</button>
        </form>
        <form className="panel" onSubmit={retire}>
          <h3>Remove unsold codes</h3>
          <p className="muted small">Use this for a bad batch. Only unsold codes can be removed, and the reason is kept on record.</p>
          <div className="field">{productSelect(rt, setRt)}</div>
          <div className="row">
            <div className="field"><input className="input" type="number" min="1" required value={rt.count} onChange={pick(rt, setRt, 'count')} aria-label="How many codes" /></div>
            <div className="field"><input className="input" required minLength={3} value={rt.reason} onChange={pick(rt, setRt, 'reason')} placeholder="Reason" aria-label="Reason" /></div>
          </div>
          <button className="btn btn-danger">Remove codes</button>
        </form>
      </div>


      <form className="panel" onSubmit={create}>
        <h3>New product</h3>
        <div className="row">
          <div className="field"><label htmlFor="sku">SKU</label><input id="sku" className="input" required value={np.sku} onChange={pick(np, setNp, 'sku')} /></div>
          <div className="field"><label htmlFor="pn">Name</label><input id="pn" className="input" required value={np.name} onChange={pick(np, setNp, 'name')} /></div>
          <div className="field"><label htmlFor="br">Brand</label><input id="br" className="input" value={np.brand} onChange={pick(np, setNp, 'brand')} /></div>
        </div>
        <div className="row">
          <div className="field"><label htmlFor="pp">Price (₱)</label><input id="pp" type="number" min="1" step="0.01" className="input" required value={np.price} onChange={pick(np, setNp, 'price')} /></div>
          <div className="field"><label htmlFor="pc">Kind</label>
            <select id="pc" className="input" required value={np.categoryId} onChange={pick(np, setNp, 'categoryId')}><option value="">Choose a kind</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          </div>
        </div>
        <div className="field"><label htmlFor="pd">Description</label><input id="pd" className="input" value={np.description} onChange={pick(np, setNp, 'description')} /></div>
        <button className="btn">Create product</button>
      </form>
    </>
  );
}


// ---------------------------------------------------------------- coupons
function AdminCoupons() {
  const notify = useToast();
  const fail = useFail();
  const [list, setList] = useState([]);
  const blank = { code: '', type: 'percentage', value: '', minSpend: '', usageLimit: '', perCustomerLimit: '', expiresAt: '' };
  const [f, setF] = useState(blank);
  const load = useCallback(() => api('/admin/coupons').then((r) => setList(r.data)).catch(fail), []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [load]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });


  const create = async (e) => {
    e.preventDefault();
    const body = { code: f.code.trim(), type: f.type, value: f.type === 'fixed' ? Math.round(Number(f.value) * 100) : Number(f.value), minSpendCents: Math.round(Number(f.minSpend || 0) * 100) };
    if (f.usageLimit) body.usageLimit = Number(f.usageLimit);
    if (f.perCustomerLimit) body.perCustomerLimit = Number(f.perCustomerLimit);
    if (f.expiresAt) body.expiresAt = new Date(f.expiresAt).toISOString();
    try { await api('/admin/coupons', { method: 'POST', body }); notify('Coupon created.'); setF(blank); load(); } catch (err) { fail(err); }
  };
  const toggle = async (c) => { try { await api(`/admin/coupons/${c.id}`, { method: 'PATCH', body: { isActive: !c.isActive } }); load(); } catch (err) { fail(err); } };


  return (
    <>
      <div className="table-wrap panel">
        <table>
          <thead><tr><th>Code</th><th>Discount</th><th>Minimum spend</th><th>Used</th><th>Expires</th><th /></tr></thead>
          <tbody>
            {list.map((c) => (
              <tr key={c.id}>
                <td>{c.code}</td>
                <td>{c.type === 'percentage' ? `${c.value}%` : peso(c.value)}</td>
                <td>{peso(c.minSpendCents)}</td>
                <td>{c.usedCount}{c.usageLimit ? ` of ${c.usageLimit}` : ''}</td>
                <td className="small">{c.expiresAt ? manila(c.expiresAt) : 'No expiry'}</td>
                <td><button className="btn btn-ghost btn-small" onClick={() => toggle(c)}>{c.isActive ? 'Turn off' : 'Turn on'}</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <form className="panel" onSubmit={create}>
        <h3>New coupon</h3>
        <div className="row">
          <div className="field"><label htmlFor="cc">Code</label><input id="cc" className="input" required minLength={3} value={f.code} onChange={set('code')} /></div>
          <div className="field"><label htmlFor="ct">Type</label><select id="ct" className="input" value={f.type} onChange={set('type')}><option value="percentage">Percent off</option><option value="fixed">Pesos off</option></select></div>
          <div className="field"><label htmlFor="cv">{f.type === 'fixed' ? 'Amount (₱)' : 'Percent'}</label><input id="cv" type="number" min="1" step={f.type === 'fixed' ? '0.01' : '1'} max={f.type === 'percentage' ? 100 : undefined} className="input" required value={f.value} onChange={set('value')} /></div>
        </div>
        <div className="row">
          <div className="field"><label htmlFor="cm">Minimum spend (₱)</label><input id="cm" type="number" min="0" className="input" value={f.minSpend} onChange={set('minSpend')} /></div>
          <div className="field"><label htmlFor="cu">Total uses</label><input id="cu" type="number" min="1" className="input" value={f.usageLimit} onChange={set('usageLimit')} /></div>
          <div className="field"><label htmlFor="cp">Uses per customer</label><input id="cp" type="number" min="1" className="input" value={f.perCustomerLimit} onChange={set('perCustomerLimit')} /></div>
          <div className="field"><label htmlFor="ce">Expires</label><input id="ce" type="datetime-local" className="input" value={f.expiresAt} onChange={set('expiresAt')} /></div>
        </div>
        <button className="btn">Create coupon</button>
      </form>
    </>
  );
}


export default function Admin() {
  return (
    <div className="wrap" style={{ paddingBottom: '4rem' }}>
      <div className="page-title"><h1>Store admin</h1></div>
      <nav className="admin-nav" aria-label="Admin">
        <NavLink end to="/admin" className={({ isActive }) => (isActive ? 'active' : '')}>Overview</NavLink>
        <NavLink to="/admin/orders" className={({ isActive }) => (isActive ? 'active' : '')}>Orders</NavLink>
        <NavLink to="/admin/products" className={({ isActive }) => (isActive ? 'active' : '')}>Products and codes</NavLink>
        <NavLink to="/admin/coupons" className={({ isActive }) => (isActive ? 'active' : '')}>Coupons</NavLink>
      </nav>
      <Routes>
        <Route index element={<Dashboard />} />
        <Route path="orders" element={<AdminOrders />} />
        <Route path="products" element={<AdminProducts />} />
        <Route path="coupons" element={<AdminCoupons />} />
      </Routes>
    </div>
  );
}