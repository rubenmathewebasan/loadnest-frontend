import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api, peso, manila, friendly } from '../api.js';
import { useToast, useFail, useCart } from '../store.jsx';


export const statusLabel = (s) => ({
  pending_payment: 'Awaiting payment', paid: 'Paid', completed: 'Completed', cancelled: 'Cancelled', expired: 'Expired',
}[s] || s);


const mask = (c) => c.replace(/[A-Za-z0-9]/g, '•');


function CodeCard({ item }) {
  const [shown, setShown] = useState(false);
  const notify = useToast();
  const copy = async () => {
    try { await navigator.clipboard.writeText(item.code); notify('Code copied.'); } catch { notify('Could not copy. Select the code and copy it by hand.', 'error'); }
  };
  return (
    <div className="code-card">
      <h4>{item.productName}</h4>
      <div className="code-line">
        <code className={`code${shown ? ' shown' : ''}`}>{shown ? item.code : mask(item.code)}</code>
        <button className="btn btn-ghost btn-small" onClick={() => setShown(!shown)}>{shown ? 'Hide code' : 'Reveal code'}</button>
        <button className="btn btn-ghost btn-small" onClick={copy}>Copy</button>
      </div>
    </div>
  );
}


function Countdown({ to }) {
  const [left, setLeft] = useState(() => new Date(to) - Date.now());
  useEffect(() => { const t = setInterval(() => setLeft(new Date(to) - Date.now()), 1000); return () => clearInterval(t); }, [to]);
  if (left <= 0) return <span>The reservation window has ended. Refresh to see the latest status.</span>;
  const m = Math.floor(left / 60000);
  const s = String(Math.floor((left % 60000) / 1000)).padStart(2, '0');
  return <span>Your codes are held for {m}:{s} more.</span>;
}


export default function Order() {
  const { id } = useParams();
  const [sp] = useSearchParams();
  const [order, setOrder] = useState(null);
  const [codes, setCodes] = useState(null);
  const [codesError, setCodesError] = useState('');
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const fail = useFail();
  const failRef = useRef(fail);
  failRef.current = fail; // latest version, without restarting effects
  const { refresh: refreshCart } = useCart();


  const load = useCallback(() => api(`/orders/${id}`).then((r) => { setOrder(r.data); return r.data; }), [id]);
  const verify = useCallback(() => api(`/orders/${id}/verify-payment`, { method: 'POST' }).then((r) => { setOrder(r.data); return r.data; }), [id]);
  const loadCodes = useCallback(() => {
    setCodesError('');
    api(`/orders/${id}/codes`).then((r) => setCodes(r.data.codes)).catch((e) => setCodesError(friendly(e)));
  }, [id]);


  useEffect(() => {
    load().catch((e) => setError(e.status === 404 ? 'We could not find that order.' : friendly(e)));
  }, [load]);


  // Coming back from Maya: the page redirect proves nothing, so ask the backend to check with Maya itself.
  const returning = sp.get('payment') === 'return';
  useEffect(() => {
    if (!returning) return undefined;
    let stop = false;
    (async () => {
      setNote('Confirming your payment with Maya…');
      for (let i = 0; i < 6 && !stop; i += 1) {
        try {
          const o = await verify();
          if (o.status !== 'pending_payment') break;
        } catch (e) {
          if (!stop) failRef.current(e);
          break;
        }
        await new Promise((r) => setTimeout(r, 3000));
      }
      if (!stop) setNote('');
    })();
    return () => { stop = true; };
  }, [returning, verify]);


  const paid = Boolean(order && (order.status === 'paid' || order.status === 'completed'));
  // Refresh the cart badge once payment is confirmed (the server empties the cart then).
  useEffect(() => { if (paid) refreshCart(); }, [paid]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (paid && !codes) loadCodes(); }, [paid, codes, loadCodes]);


  const check = async () => { setBusy(true); try { await verify(); } catch (e) { fail(e); } finally { setBusy(false); } };
  const cancel = async () => {
    if (!window.confirm('Cancel this order? Your reserved codes go back on sale.')) return;
    setBusy(true);
    try { const r = await api(`/orders/${id}/cancel`, { method: 'POST' }); setOrder(r.data); } catch (e) { fail(e); } finally { setBusy(false); }
  };


  if (error) return <div className="wrap section"><p className="note error">{error}</p><Link to="/orders">Back to my orders</Link></div>;
  if (!order) return <p className="loading">Loading…</p>;


  const pending = order.status === 'pending_payment';
  const inactive = order.status === 'cancelled' || order.status === 'expired';
  return (
    <div className="wrap">
      <div className="page-title">
        <p className="muted"><Link to="/orders">My orders and codes</Link></p>
        <h1>Order {order.id.slice(0, 8)}</h1>
        <span className={`pill ${order.status}`}>{statusLabel(order.status)}</span>
      </div>

      {note && <p className="note" role="status">{note}</p>}
      {sp.get('payment') === 'cancelled' && pending && <p className="note">You left Maya without paying. Your codes stay reserved for a little longer, so you can pay again or cancel.</p>}
      {inactive && <p className="note">This order is no longer active. Any reserved codes were released.</p>}
      {order.flagged && <p className="note error">Something about this payment needs a check by our team. Your codes will not be lost. Contact the store if this stays for long.</p>}

      <div className="two-col">
        <div>
          {pending && (
            <section className="panel">
              <h3>Complete your payment</h3>
              <p className="muted"><Countdown to={order.expiresAt} /></p>
              <div className="row">
                {order.checkoutUrl && <a className="btn" href={order.checkoutUrl}>Pay with Maya</a>}
                <button className="btn btn-ghost" onClick={check} disabled={busy}>I have paid, check now</button>
                <button className="btn btn-danger" onClick={cancel} disabled={busy}>Cancel order</button>
              </div>
            </section>
          )}

          {paid && (
            <section style={{ marginBottom: '2.5rem' }}>
              <h2>Your codes</h2>
              <p className="muted">Only you can see these. Reveal a code only when you are ready to use it.</p>
              {codesError ? (
                <div className="note error">
                  {codesError} <button className="btn btn-ghost btn-small" onClick={loadCodes}>Try again</button>
                </div>
              ) : !codes ? (
                <p className="loading">Loading your codes…</p>
              ) : (
                <div className="codes">{codes.map((c, i) => <CodeCard key={i} item={c} />)}</div>
              )}
            </section>
          )}

          <h3>Items</h3>
          {order.items.map((i) => (
            <div className="line" key={i.id} style={{ gridTemplateColumns: '1fr auto' }}>
              <div><div className="line-name">{i.name}</div><div className="muted small">{peso(i.unitPriceCents)} × {i.quantity}</div></div>
              <div>{peso(i.lineTotalCents)}</div>
            </div>
          ))}

          <h3 style={{ marginTop: '2.5rem' }}>What has happened</h3>
          <ol className="timeline">
            {order.history.map((h) => (
              <li key={h.id}><strong>{statusLabel(h.toStatus)}</strong> <span className="muted small">{manila(h.createdAt)}</span>{h.note && <div className="muted small">{h.note}</div>}</li>
            ))}
          </ol>
        </div>

        <aside className="summary">
          <h3>Amounts</h3>
          <div className="sum-row"><span>Subtotal</span><span>{peso(order.subtotalCents)}</span></div>
          {order.couponDiscountCents > 0 && <div className="sum-row"><span>Coupon {order.couponCode}</span><span>−{peso(order.couponDiscountCents)}</span></div>}
          <div className="sum-row"><span>Delivery (digital)</span><span>{peso(order.shippingCents)}</span></div>
          <div className="sum-row sum-total"><span>Total</span><span>{peso(order.totalCents)}</span></div>
          <p className="muted small">Placed {manila(order.createdAt)}{order.paidAt ? `. Paid ${manila(order.paidAt)}` : ''}.</p>
        </aside>
      </div>
    </div>
  );
}