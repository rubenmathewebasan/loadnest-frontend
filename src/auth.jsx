import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { api, tokenStore } from './api.js';

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!tokenStore.get()) { setReady(true); return; }
    api('/auth/me').then((r) => setUser(r.data)).catch(() => tokenStore.set(null)).finally(() => setReady(true));
  }, []);

  const finish = (r) => { tokenStore.set(r.data.token); setUser(r.data.user); return r.data.user; };
  const login = useCallback(async (email, password) => finish(await api('/auth/login', { method: 'POST', body: { email, password }, auth: false })), []);
  const register = useCallback(async (name, email, password) => finish(await api('/auth/register', { method: 'POST', body: { name, email, password }, auth: false })), []);
  const logout = useCallback(() => { tokenStore.set(null); setUser(null); }, []);

  return <AuthCtx.Provider value={{ user, ready, login, register, logout }}>{children}</AuthCtx.Provider>;
}

export function Protected({ admin = false, children }) {
  const { user, ready } = useAuth();
  const location = useLocation();
  if (!ready) return <p className="loading">Loading…</p>;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  if (admin && user.role !== 'admin') return <Navigate to="/" replace />;
  return children;
}
