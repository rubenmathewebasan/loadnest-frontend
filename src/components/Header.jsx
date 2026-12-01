import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { useCart } from '../store.jsx';


export function Logo() {
  return (
    <svg width="30" height="30" viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="26" fill="none" stroke="#d4b472" strokeWidth="2.5" />
      <circle cx="32" cy="32" r="16" fill="none" stroke="#d4b472" strokeWidth="1.5" opacity="0.6" />
      <circle cx="32" cy="32" r="6" fill="#d4b472" />
    </svg>
  );
}


export default function Header() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const signOut = () => { close(); logout(); navigate('/'); };

  return (
    <header className={`site-header${open ? ' menu-open' : ''}`}>
      <div className="wrap header-in">
        <Link to="/" className="brand" onClick={close}><Logo />LoadNest</Link>

        <button
          type="button"
          className="menu-btn"
          aria-controls="main-nav"
          aria-expanded={open}
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((o) => !o)}
        >
          <span aria-hidden="true">{open ? '✕' : '☰'}</span>
        </button>

        <nav id="main-nav" className="nav" aria-label="Main" onClick={close}>
          <NavLink to="/shop">Vouchers</NavLink>
          <NavLink to="/finder">Top-up finder</NavLink>
          {user && <NavLink to="/orders">My orders and codes</NavLink>}
          {user && user.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}
        </nav>

        <div className="header-tools">
          {user && (
            <Link to="/cart" className="cart-link" onClick={close} aria-label={`Cart, ${count} items`}>
              Cart <span className="cart-count">{count}</span>
            </Link>
          )}
          {user ? (
            <>
              <span className="muted small">{user.name}</span>
              <button className="link-btn" onClick={signOut}>Sign out</button>
            </>
          ) : (
            <>
              <Link to="/login" onClick={close}>Sign in</Link>
              <Link to="/register" className="btn btn-small" onClick={close}>Create account</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}