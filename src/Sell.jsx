import React, { useRef, useState } from 'react';
import { formatCentavos, loadData, recordSale, SaleError, toCentavos } from './storage.js';
import './Sell.css';

function loadProducts() {
  try {
    return { products: loadData().products, loadError: false };
  } catch {
    return { products: [], loadError: true };
  }
}

export default function Sell({ cart, setCart }) {
  const [store, setStore] = useState(loadProducts);
  const [selectedId, setSelectedId] = useState(null);
  const [amount, setAmount] = useState('1');
  const [addError, setAddError] = useState('');
  const [status, setStatus] = useState(null); // { type, text } or null
  const soldCart = useRef(null); // Stops the same cart from being saved twice.

  // Combine each cart entry with the latest product details.
  const lines = cart.flatMap(({ productId, quantity }) => {
    const product = store.products.find((item) => item.id === productId);
    if (!product) return [];
    return [{ productId, quantity, product, subtotal: toCentavos(product.price) * quantity }];
  });
  const total = lines.reduce((sum, line) => sum + line.subtotal, 0);

  const inCart = (id) => cart.find((item) => item.productId === id)?.quantity ?? 0;

  function selectProduct(id) {
    setSelectedId(id);
    setAmount('1');
    setAddError('');
    setStatus(null);
  }

  function setQuantity(productId, quantity) {
    setStatus(null);
    setCart(cart.map((item) => (item.productId === productId ? { ...item, quantity } : item)));
  }

  function addToCart(event, product) {
    event.preventDefault();
    const text = amount.trim();

    if (!/^\d+$/.test(text) || Number(text) < 1) {
      setAddError('Use a whole number, 1 or more.');
      return;
    }
    const already = inCart(product.id);
    const quantity = already + Number(text);
    if (quantity > product.quantity) {
      setAddError(already
        ? `Only ${product.quantity} in stock, and ${already} already in the cart.`
        : `Only ${product.quantity} in stock.`);
      return;
    }

    if (already) {
      setQuantity(product.id, quantity); // Same product: combine the quantities.
    } else {
      setCart([...cart, { productId: product.id, quantity }]);
    }
    setSelectedId(null);
    setStatus(null);
  }

  function confirmSale() {
    if (soldCart.current === cart) return;
    setStatus(null);

    try {
      const data = recordSale(
        lines.map(({ productId, quantity }) => ({ productId, quantity })),
        total
      );
      soldCart.current = cart;
      setStore({ products: data.products, loadError: false });
      setCart([]);
      setSelectedId(null);
      setStatus({ type: 'success', text: `Sale saved. Total: ${formatCentavos(total)}` });
    } catch (error) {
      setStore(loadProducts());
      setStatus({
        type: 'error',
        text: error instanceof SaleError
          ? error.message
          : 'The sale was not saved. No stock was deducted. Browser storage may be full, blocked, or damaged.',
      });
    }
  }

  if (store.loadError) {
    return (
      <p className="message error" role="alert">
        Saved products could not be loaded. Browser storage may be blocked or damaged.
      </p>
    );
  }

  return (
    <>
      <h2>Products</h2>
      {store.products.length === 0 ? (
        <p className="placeholder">No products yet. Add products on the Inventory screen.</p>
      ) : (
        <ul className="product-list">
          {store.products.map((product) => (
            <li key={product.id}>
              <button
                type="button"
                className={`product-card ${selectedId === product.id ? 'selectable' : ''}`}
                disabled={product.quantity === 0}
                aria-expanded={selectedId === product.id}
                onClick={() => selectProduct(product.id)}
              >
                <strong>{product.name}</strong>
                <span className="product-price">{formatCentavos(toCentavos(product.price))}</span>
                <span className="product-quantity">
                  {product.quantity === 0 ? 'Out of stock' : `Remaining: ${product.quantity}`}
                  {inCart(product.id) > 0 && ` (${inCart(product.id)} in cart)`}
                </span>
              </button>

              {selectedId === product.id && (
                <form className="sell-form" onSubmit={(event) => addToCart(event, product)} noValidate>
                  <div className="field">
                    <label htmlFor="sell-amount">Quantity to buy</label>
                    <input
                      id="sell-amount"
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      value={amount}
                      onFocus={(event) => event.target.select()}
                      onChange={(event) => {
                        setAmount(event.target.value);
                        setAddError('');
                      }}
                      aria-invalid={addError ? true : undefined}
                    />
                    {addError && <p className="field-error" role="alert">{addError}</p>}
                  </div>
                  <button type="submit" className="primary-button">Add to Cart</button>
                  <button type="button" className="secondary-button" onClick={() => setSelectedId(null)}>Cancel</button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}

      <h2>Cart</h2>
      {lines.length === 0 ? (
        <p className="placeholder">Your cart is empty. Add a product to make a sale.</p>
      ) : (
        <ul className="product-list">
          {lines.map(({ productId, quantity, product, subtotal }) => (
            <li key={productId} className="cart-line">
              <strong>{product.name}</strong>
              <span>{formatCentavos(toCentavos(product.price))} each</span>
              <div className="stepper">
                <button type="button" className="secondary-button" aria-label={`Decrease ${product.name}`}
                  disabled={quantity <= 1} onClick={() => setQuantity(productId, quantity - 1)}>−</button>
                <span className="stepper-count">{quantity}</span>
                <button type="button" className="secondary-button" aria-label={`Increase ${product.name}`}
                  disabled={quantity >= product.quantity} onClick={() => setQuantity(productId, quantity + 1)}>+</button>
                <button type="button" className="secondary-button remove-button"
                  onClick={() => {
                    setStatus(null);
                    setCart(cart.filter((item) => item.productId !== productId));
                  }}>Remove</button>
              </div>
              <span>Subtotal: <strong>{formatCentavos(subtotal)}</strong></span>
              {quantity > product.quantity && (
                <p className="field-error">Only {product.quantity} in stock. Reduce or remove this item.</p>
              )}
            </li>
          ))}
        </ul>
      )}

      <p className="cart-total" aria-live="polite">
        <span>Total</span>
        <strong>{formatCentavos(total)}</strong>
      </p>
      <button type="button" className="primary-button confirm-button" disabled={lines.length === 0} onClick={confirmSale}>
        Confirm Sale
      </button>
      <div aria-live="polite">
        {status && <p className={`message ${status.type}`}>{status.text}</p>}
      </div>
    </>
  );
}