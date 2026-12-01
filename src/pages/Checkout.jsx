import { useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { api, peso, friendly, newKey } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useCart } from '../store.jsx';

export default function Checkout() {
  const { user } = useAuth();
  const { cart } = useCart();
  const navigate = useNavigate();
  const key = useRef(newKey()); // same key for retries of the same click, so a double submit cannot create two orders
  const [form, setForm] = useState({ contactName: user ? user.name : '', contactPhone: '', couponCode: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  if (cart.items.length === 0 && !busy) return <Navigate to="/cart" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    const body = { contactName: form.contactName.trim(), contactPhone: form.contactPhone.trim() };
    if (form.couponCode.trim()) body.couponCode = form.couponCode.trim();
    try {
      const r = await api('/checkout', { method: 'POST', body, headers: { 'Idempotency-Key': key.current } });
      const order = r.data;
      if (order.checkoutUrl) window.location.assign(order.checkoutUrl); // Maya's hosted payment page
      else navigate(`/orders/${order.id}`);
    } catch (err) {
      if (err.status >= 400 && err.status < 500) key.current = newKey(); // a rejected request created nothing, so a fresh key is safe
      setError(friendly(err));
      setBusy(false);
    }
  };

  return (
    <div className="wrap">
      <div className="page-title"><h1>Checkout</h1></div>
      <div className="two-col">
        <form onSubmit={submit}>
          {error && <p className="note error" role="alert">{error}</p>}
          <p className="muted">Vouchers are digital, so there is no address and no delivery fee. We keep your codes reserved while you pay.</p>
          <div className="field"><label htmlFor="n">Full name</label><input id="n" className="input" required maxLength={80} value={form.contactName} onChange={set('contactName')} autoComplete="name" /></div>
          <div className="field"><label htmlFor="p">Mobile number</label><input id="p" className="input" required minLength={7} maxLength={20} inputMode="tel" value={form.contactPhone} onChange={set('contactPhone')} placeholder="09171234567" autoComplete="tel" /></div>
          <div className="field"><label htmlFor="c">Coupon code, if you have one</label><input id="c" className="input" maxLength={40} value={form.couponCode} onChange={set('couponCode')} /></div>
          <button className="btn" disabled={busy}>{busy ? 'Reserving your codes…' : 'Pay with Maya'}</button>
          <p className="muted small" style={{ marginTop: '1rem' }}>You will leave this site to pay on Maya's secure page, then come back to see your codes.</p>
        </form>
        <aside className="summary">
          <h3>Your order</h3>
          {cart.items.map((i) => <div className="sum-row" key={i.productId}><span>{i.name} × {i.quantity}</span><span>{peso(i.lineTotalCents)}</span></div>)}
          <div className="sum-row"><span>Delivery</span><span>Digital, ₱0.00</span></div>
          <div className="sum-row sum-total"><span>Subtotal</span><span>{peso(cart.subtotalCents)}</span></div>
          <p className="muted small">A coupon is checked and applied by the server when you pay. The final total is shown on your order.</p>
          <Link to="/cart" className="small">Change your cart</Link>
        </aside>
      </div>
    </div>
  );
}
