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
  return (
    <header className="site-header">
      <div className="wrap header-in">
        <Link to="/" className="brand"><Logo />LoadNest</Link>
        <nav className="nav" aria-label="Main">
          <NavLink to="/shop">Vouchers</NavLink>
          <NavLink to="/finder">Top-up finder</NavLink>
          {user && <NavLink to="/orders">My orders and codes</NavLink>}
          {user && user.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}
        </nav>
        <div className="header-tools">
          {user && (
            <Link to="/cart" className="cart-link" aria-label={`Cart, ${count} items`}>
              Cart <span className="cart-count">{count}</span>
            </Link>
          )}
          {user ? (
            <>
              <span className="muted small">{user.name}</span>
              <button className="link-btn" onClick={() => { logout(); navigate('/'); }}>Sign out</button>
            </>
          ) : (
            <>
              <Link to="/login">Sign in</Link>
              <Link to="/register" className="btn btn-small">Create account</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
