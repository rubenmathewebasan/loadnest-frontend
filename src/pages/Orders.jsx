import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, peso, manila, friendly } from '../api.js';
import { statusLabel } from './Order.jsx';

export default function Orders() {
  const [res, setRes] = useState(null);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => { api(`/orders?page=${page}&limit=10`).then(setRes).catch((e) => setError(friendly(e))); }, [page]);

  const pages = res ? Math.max(1, Math.ceil(res.meta.total / res.meta.limit)) : 1;
  return (
    <div className="wrap">
      <div className="page-title"><h1>My orders and codes</h1></div>
      {error && <p className="note error">{error}</p>}
      {!res && !error && <p className="loading">Loading…</p>}
      {res && res.data.length === 0 && <div className="empty"><h3>No orders yet</h3><p className="muted">When you buy a voucher, it appears here with its code.</p><Link to="/shop" className="btn">Browse vouchers</Link></div>}
      {res && res.data.length > 0 && (
        <div style={{ borderTop: '1px solid var(--line)' }}>
          {res.data.map((o) => (
            <Link to={`/orders/${o.id}`} className="order-row" key={o.id}>
              <div><strong>{o.items.map((i) => `${i.name} × ${i.quantity}`).join(', ')}</strong><div className="muted small">{manila(o.createdAt)}</div></div>
              <div>{peso(o.totalCents)}</div>
              <div><span className={`pill ${o.status}`}>{statusLabel(o.status)}</span></div>
              <div className="muted small">Open</div>
            </Link>
          ))}
        </div>
      )}
      {pages > 1 && (
        <div className="pager">
          <button className="btn btn-ghost btn-small" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span className="muted">Page {page} of {pages}</span>
          <button className="btn btn-ghost btn-small" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
    </div>
  );
}
