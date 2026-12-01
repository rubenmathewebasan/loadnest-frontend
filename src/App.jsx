import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import { Protected } from './auth.jsx';
import Home from './pages/Home.jsx';
import Shop from './pages/Shop.jsx';
import Product from './pages/Product.jsx';
import Cart from './pages/Cart.jsx';
import Checkout from './pages/Checkout.jsx';
import Orders from './pages/Orders.jsx';
import Order from './pages/Order.jsx';
import Finder from './pages/Finder.jsx';
import Login from './pages/Login.jsx';
import Admin from './pages/Admin.jsx';
import PwaPrompt from './components/PwaPrompt.jsx';

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

export default function App() {
  return (
    <>
      <PwaPrompt />
      <ScrollTop />
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/product/:id" element={<Product />} />
          <Route path="/finder" element={<Protected><Finder /></Protected>} />
          <Route path="/cart" element={<Protected><Cart /></Protected>} />
          <Route path="/checkout" element={<Protected><Checkout /></Protected>} />
          <Route path="/orders" element={<Protected><Orders /></Protected>} />
          <Route path="/orders/:id" element={<Protected><Order /></Protected>} />
          <Route path="/login" element={<Login mode="login" />} />
          <Route path="/register" element={<Login mode="register" />} />
          <Route path="/admin/*" element={<Protected admin><Admin /></Protected>} />
          <Route path="*" element={<div className="wrap section"><h1>Page not found</h1><p><Link to="/">Back to the home page</Link></p></div>} />
        </Routes>
      </main>
      <Footer />
    </>
  );
}
