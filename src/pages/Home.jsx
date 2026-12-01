import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { Voucher } from '../components/Voucher.jsx';

export default function Home() {
  const [cats, setCats] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    api('/categories', { auth: false }).then((r) => setCats(r.data)).catch(() => setOffline(true));
    api('/products?sort=newest&limit=4', { auth: false }).then((r) => setFeatured(r.data)).catch(() => setOffline(true));
  }, []);

  return (
    <>
      <section className="hero wrap">
        <div className="hero-grid">
          <div>
            <h1>Top-ups and gift cards, delivered the moment you pay.</h1>
            <p className="lede">Mobile load, game credits and streaming cards. Each code is sold once, and it appears on your order page only after Maya confirms your payment.</p>
            <div className="hero-actions">
              <Link to="/shop" className="btn">Browse vouchers</Link>
              <Link to="/finder" className="btn btn-ghost">Ask the top-up finder</Link>
            </div>
          </div>
          <div className="hero-voucher" aria-hidden="true">
            <div className="v-wrap">
              <div className="voucher">
                <div className="voucher-body">
                  <div className="voucher-cat">Game credits</div>
                  <h3 className="voucher-name">DemoPlay 100 Credits</h3>
                  <div className="voucher-brand">Sold once, to one buyer</div>
                  <div className="sample-code">DEMO-••••-••••-••••</div>
                  <div className="sample-note">Your code is revealed here after payment is confirmed.</div>
                </div>
                <div className="voucher-stub">
                  <span className="voucher-price">₱99.00</span>
                  <span className="voucher-stock">Digital delivery</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {offline && <div className="wrap"><p className="note error">The shop is waking up. Wait about a minute, then refresh the page.</p></div>}

      <hr className="rule" />
      <section className="section wrap">
        <div className="section-head"><h2>Shop by kind</h2></div>
        <div className="cat-list">
          {cats.map((c) => (
            <Link key={c.id} to={`/shop?categoryId=${c.id}`} className="cat-row">
              <span>{c.name}</span>
              {c.dailyLimit ? <span className="muted small">Up to {c.dailyLimit} per day per account</span> : null}
            </Link>
          ))}
        </div>
      </section>

      {featured.length > 0 && (
        <section className="section-tight wrap">
          <div className="section-head">
            <h2>Newly added</h2>
            <Link to="/shop">See all vouchers</Link>
          </div>
          <div className="grid">
            {featured.map((p) => <Voucher key={p.id} product={p} to={`/product/${p.id}`} />)}
          </div>
        </section>
      )}

      <section className="section wrap">
        <h2>How a purchase works</h2>
        <div className="steps">
          <div className="step"><span className="step-n">1</span><h3>Choose a voucher</h3><p className="muted">Add it to your cart. We hold the exact codes for you while you pay.</p></div>
          <div className="step"><span className="step-n">2</span><h3>Pay on Maya</h3><p className="muted">You pay on Maya's own page. We never see your card or wallet details.</p></div>
          <div className="step"><span className="step-n">3</span><h3>Get your code</h3><p className="muted">Once Maya confirms the payment, the code shows on your order page. Nobody else can see it.</p></div>
        </div>
      </section>
    </>
  );
}
