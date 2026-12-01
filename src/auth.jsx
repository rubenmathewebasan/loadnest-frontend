import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { api, tokenStore, SIGNED_OUT_EVENT } from './api.js';


const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);


export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  const logout = useCallback(() => { tokenStore.set(null); setUser(null); }, []);

  // Restore the session. A 401 means the token is bad, so clear it.
  // Any other error (for example, the server is waking up) keeps the token and retries.
  useEffect(() => {
    if (!tokenStore.get()) { setReady(true); return undefined; }
    let cancelled = false;
    (async () => {
      for (let attempt = 0; attempt < 3 && !cancelled; attempt += 1) {
        try {
          const r = await api('/auth/me');
          if (!cancelled) setUser(r.data);
          break;
        } catch (e) {
          if (e.status === 401) { tokenStore.set(null); break; }
          await new Promise((res) => setTimeout(res, 2500));
        }
      }
      if (!cancelled) setReady(true);
    })();
    return () => { cancelled = true; };
  }, []);

  // api.js fires this when a signed-in request is rejected, so the header matches reality.
  useEffect(() => {
    window.addEventListener(SIGNED_OUT_EVENT, logout);
    return () => window.removeEventListener(SIGNED_OUT_EVENT, logout);
  }, [logout]);

  const finish = (r) => { tokenStore.set(r.data.token); setUser(r.data.user); return r.data.user; };
  const login = useCallback(async (email, password) => finish(await api('/auth/login', { method: 'POST', body: { email, password }, auth: false })), []);
  const register = useCallback(async (name, email, password) => finish(await api('/auth/register', { method: 'POST', body: { name, email, password }, auth: false })), []);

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