import { Link } from 'react-router-dom';
import { peso } from '../api.js';

export function stockText(stock) {
  if (stock <= 0) return { text: 'Sold out', low: true };
  if (stock <= 3) return { text: `Only ${stock} left`, low: true };
  return { text: `${stock} in stock`, low: false };
}

// The product drawn as an ivory voucher: category on the foil strip, price on the tear-off stub.
export function Voucher({ product, to }) {
  const s = stockText(product.stock);
  const catName = product.category && typeof product.category === 'object' ? product.category.name : product.category; // AI results send the category as plain text
  const body = (
    <div className="v-wrap">
      <div className="voucher">
        <div className="voucher-body">
          <div className="voucher-cat">{catName || 'Voucher'}</div>
          <h3 className="voucher-name">{product.name}</h3>
          {product.brand && <div className="voucher-brand">{product.brand}</div>}
        </div>
        <div className="voucher-stub">
          <span className="voucher-price">{peso(product.priceCents)}</span>
          <span className={`voucher-stock${s.low ? ' low' : ''}`}>{s.text}</span>
        </div>
      </div>
    </div>
  );
  return to ? <Link to={to} className="v-link">{body}</Link> : body;
}
