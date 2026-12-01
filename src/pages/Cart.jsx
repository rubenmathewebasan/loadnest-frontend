import { Link, useNavigate } from 'react-router-dom';
import { peso } from '../api.js';
import { useCart, useFail } from '../store.jsx';

export default function Cart() {
  const { cart, setQty, remove } = useCart();
  const fail = useFail();
  const navigate = useNavigate();
  const run = (fn) => fn().catch(fail);
  const blocked = cart.items.some((i) => !i.available);

  return (
    <div className="wrap">
      <div className="page-title"><h1>Your cart</h1></div>
      {cart.items.length === 0 ? (
        <div className="empty"><h3>Your cart is empty</h3><p className="muted">Pick a voucher and it will wait here.</p><Link to="/shop" className="btn">Browse vouchers</Link></div>
      ) : (
        <div className="two-col">
          <div>
            {cart.items.map((i) => (
              <div className="line" key={i.productId}>
                <div>
                  <Link to={`/product/${i.productId}`} className="line-name" style={{ textDecoration: 'none', color: 'inherit' }}>{i.name}</Link>
                  <div className="muted small">{peso(i.unitPriceCents)} each</div>
                  {!i.available && <div className="small" style={{ color: 'var(--garnet)' }}>Not enough stock for this quantity. Lower it to continue.</div>}
                </div>
                <div className="qty">
                  <button aria-label="Fewer" onClick={() => i.quantity > 1 && run(() => setQty(i.productId, i.quantity - 1))}>−</button>
                  <span>{i.quantity}</span>
                  <button aria-label="More" onClick={() => run(() => setQty(i.productId, i.quantity + 1))}>+</button>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div>{peso(i.lineTotalCents)}</div>
                  <button className="link-btn small" onClick={() => run(() => remove(i.productId))}>Remove</button>
                </div>
              </div>
            ))}
          </div>
          <aside className="summary">
            <h3>Order summary</h3>
            <dl>
              <div className="sum-row"><dt>Subtotal</dt><dd style={{ margin: 0 }}>{peso(cart.subtotalCents)}</dd></div>
              <div className="sum-row"><dt>Delivery</dt><dd style={{ margin: 0 }}>Digital, ₱0.00</dd></div>
              <div className="sum-row sum-total"><dt>Total before coupon</dt><dd style={{ margin: 0 }}>{peso(cart.subtotalCents)}</dd></div>
            </dl>
            <button className="btn" style={{ width: '100%' }} disabled={blocked} onClick={() => navigate('/checkout')}>Continue to checkout</button>
          </aside>
        </div>
      )}
    </div>
  );
}
