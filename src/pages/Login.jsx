import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { friendly } from '../api.js';

export default function Login({ mode }) {
  const isRegister = mode === 'register';
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const user = isRegister ? await register(form.name.trim(), form.email.trim(), form.password) : await login(form.email.trim(), form.password);
      navigate((location.state && location.state.from) || (user.role === 'admin' ? '/admin' : '/'), { replace: true });
    } catch (err) { setError(friendly(err)); setBusy(false); }
  };

  return (
    <div className="auth">
      <div className="auth-art">
        <h1 style={{ maxWidth: '24rem' }}>{isRegister ? 'Your codes, kept in one place.' : 'Welcome back.'}</h1>
        <p className="muted" style={{ maxWidth: '26rem' }}>An account keeps your cart and your orders, and it is the only place your voucher codes will ever be shown.</p>
      </div>
      <form className="auth-form" onSubmit={submit}>
        <h2>{isRegister ? 'Create your account' : 'Sign in'}</h2>
        {error && <p className="note error" role="alert">{error}</p>}
        {isRegister && <div className="field"><label htmlFor="name">Full name</label><input id="name" className="input" required minLength={2} maxLength={80} value={form.name} onChange={set('name')} autoComplete="name" /></div>}
        <div className="field"><label htmlFor="email">Email</label><input id="email" type="email" className="input" required value={form.email} onChange={set('email')} autoComplete="email" /></div>
        <div className="field"><label htmlFor="pw">Password</label><input id="pw" type="password" className="input" required minLength={isRegister ? 8 : 1} value={form.password} onChange={set('password')} autoComplete={isRegister ? 'new-password' : 'current-password'} />{isRegister && <span className="muted small">At least 8 characters.</span>}</div>
        <button className="btn" disabled={busy}>{busy ? 'One moment…' : isRegister ? 'Create account' : 'Sign in'}</button>
        <p className="muted" style={{ marginTop: '1.5rem' }}>
          {isRegister ? <>Already have an account? <Link to="/login" state={location.state}>Sign in</Link></> : <>New here? <Link to="/register" state={location.state}>Create an account</Link></>}
        </p>
      </form>
    </div>
  );
}
