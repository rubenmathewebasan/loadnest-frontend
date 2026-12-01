import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, friendly } from './api.js';
import { useAuth } from './auth.jsx';

// ---------- cart (kept on the server so it follows the customer) ----------
const CartCtx = createContext(null);
export const useCart = () => useContext(CartCtx);
const EMPTY = { items: [], subtotalCents: 0 };

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState(EMPTY);

  const refresh = useCallback(async () => {
    if (!user) { setCart(EMPTY); return; }
    try { setCart((await api('/cart')).data); } catch { /* keep the old cart on a failed refresh */ }
  }, [user]);
  useEffect(() => { refresh(); }, [refresh]);

  const set = async (call) => { const r = await call(); setCart(r.data); return r.data; };
  const value = {
    cart,
    count: cart.items.reduce((n, i) => n + i.quantity, 0),
    refresh,
    add: (productId, quantity = 1) => set(() => api('/cart/items', { method: 'POST', body: { productId, quantity } })),
    setQty: (productId, quantity) => set(() => api(`/cart/items/${productId}`, { method: 'PATCH', body: { quantity } })),
    remove: (productId) => set(() => api(`/cart/items/${productId}`, { method: 'DELETE' })),
  };
  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}

// ---------- toasts ----------
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const notify = useCallback((message, kind = 'ok') => {
    const id = Math.random();
    setItems((x) => [...x, { id, message, kind }]);
    setTimeout(() => setItems((x) => x.filter((t) => t.id !== id)), 4500);
  }, []);
  return (
    <ToastCtx.Provider value={notify}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map((t) => <div key={t.id} className={`toast ${t.kind}`}>{t.message}</div>)}
      </div>
    </ToastCtx.Provider>
  );
}

// Shows an API error as a toast in plain words.
export const useFail = () => { const notify = useToast(); return (err) => notify(friendly(err), 'error'); };
