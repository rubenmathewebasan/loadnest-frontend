import { Logo } from './Header.jsx';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap footer-in">
        <div style={{ display: 'flex', gap: '0.7rem', alignItems: 'center' }}><Logo /><span>LoadNest</span></div>
        <p style={{ maxWidth: '34rem', margin: 0 }}>
          A school project. Every voucher in this shop is a fictional demo product, and payments run on the Maya sandbox, so no real money moves.
        </p>
      </div>
    </footer>
  );
}
