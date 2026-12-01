import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { api, peso, friendly } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useCart, useToast, useFail } from '../store.jsx';
import { Voucher, stockText } from '../components/Voucher.jsx';

export default function Product() {
  const { id } = useParams();
  const { user } = useAuth();
  const { add } = useCart();
  const notify = useToast();
  const fail = useFail();
  const navigate = useNavigate();
  const [p, setP] = useState(null);
  const [error, setError] = useState('');
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setP(null); setError('');
    api(`/products/${id}`, { auth: false }).then((r) => setP(r.data)).catch((e) => setError(e.status === 404 ? 'That voucher is no longer available.' : friendly(e)));
  }, [id]);

  if (error) return <div className="wrap section"><p className="note error">{error}</p><Link to="/shop">Back to all vouchers</Link></div>;
  if (!p) return <p className="loading">Loading…</p>;

  const max = Math.min(p.stock, 10);
  const s = stockText(p.stock);
  const addToCart = async () => {
    if (!user) { navigate('/login', { state: { from: `/product/${id}` } }); return; }
    setBusy(true);
    try { await add(p.id, qty); notify(`${p.name} added to your cart.`); }
    catch (e) { fail(e); } finally { setBusy(false); }
  };

  return (
    <div className="wrap">
      <div className="product-layout">
        <Voucher product={p} />
        <div>
          <p className="muted"><Link to="/shop">All vouchers</Link></p>
          <h1 style={{ fontSize: 'clamp(2rem,4vw,3rem)' }}>{p.name}</h1>
          <div className="price-big">{peso(p.priceCents)}</div>
          {p.description && <p className="muted">{p.description}</p>}
          <ul className="facts">
            <li><span>Kind</span><span>{p.category ? p.category.name : 'Voucher'}</span></li>
            <li><span>Availability</span><span>{s.text}</span></li>
            <li><span>Delivery</span><span>Code on your order page, no fee</span></li>
            {p.category && p.category.dailyLimit ? <li><span>Daily limit</span><span>{p.category.dailyLimit} per account in this kind</span></li> : null}
          </ul>
          {p.stock > 0 ? (
            <div className="row" style={{ alignItems: 'center' }}>
              <div className="qty" style={{ flex: '0 0 auto' }}>
                <button aria-label="Fewer" onClick={() => setQty(Math.max(1, qty - 1))}>−</button>
                <span aria-live="polite">{qty}</span>
                <button aria-label="More" onClick={() => setQty(Math.min(max, qty + 1))}>+</button>
              </div>
              <button className="btn" style={{ flex: '1 1 14rem' }} onClick={addToCart} disabled={busy}>{busy ? 'Adding…' : 'Add to cart'}</button>
            </div>
          ) : <p className="note error">This voucher is sold out. Check back later or pick another.</p>}
        </div>
      </div>
    </div>
  );
}
