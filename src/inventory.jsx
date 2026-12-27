import React, { useRef, useState } from 'react';
import { createId, formatCentavos, loadData, toCentavos, updateData } from './storage.js';
import './Inventory.css';

const emptyForm = { name: '', price: '', quantity: '', location: '' };

function loadInventory() {
  try {
    return { products: loadData().products, loadError: false };
  } catch {
    return { products: [], loadError: true };
  }
}

function validate(form) {
  const errors = {};
  const name = form.name.trim();
  const price = form.price.trim();
  const quantity = form.quantity.trim();

  if (!name) errors.name = 'Enter a product name.';

  if (!price) {
    errors.price = 'Enter a selling price.';
  } else if (!/^(\d+(\.\d{0,2})?|\.\d{1,2})$/.test(price)) {
    errors.price = 'Use numbers only, with up to 2 decimal places (example: 12.50).';
  } else if (Number(price) <= 0) {
    errors.price = 'Price must be more than zero.';
  } else if (Number(price) > 1000000) {
    errors.price = 'Price must be ₱1,000,000 or less.';
  }

  if (!quantity) {
    errors.quantity = 'Enter the available quantity.';
  } else if (!/^\d+$/.test(quantity)) {
    errors.quantity = 'Use a whole number, 0 or more (example: 24).';
  } else if (Number(quantity) > 1000000) {
    errors.quantity = 'Quantity must be 1,000,000 or less.';
  }

  return errors;
}

// One form for both adding and editing. onSave throws if saving fails.
function ProductForm({ idPrefix, initialValues, submitLabel, errorText, onSave, onCancel }) {
  const [form, setForm] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(null);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm({ ...form, [name]: value });
    setErrors({ ...errors, [name]: undefined });
    setStatus(null);
  }

  function handleSubmit(event) {
    event.preventDefault();
    setStatus(null);

    const formElement = event.currentTarget;
    const newErrors = validate(form);
    setErrors(newErrors);
    const firstInvalid = Object.keys(newErrors)[0];
    if (firstInvalid) {
      formElement.elements.namedItem(firstInvalid).focus();
      return;
    }

    try {
      const successText = onSave({
        name: form.name.trim(),
        price: Number(form.price),
        quantity: Number(form.quantity),
        location: form.location.trim(),
      });
      if (successText) {
        setForm(initialValues);
        setStatus({ type: 'success', text: successText });
      }
    } catch {
      setStatus({ type: 'error', text: errorText });
    }
  }

  function field(name, label, inputMode, { optional = false, placeholder, maxLength } = {}) {
    const inputId = `${idPrefix}-${name}`;
    const errorId = `${inputId}-error`;
    return (
      <div className="field">
        <label htmlFor={inputId}>{label}</label>
        <input
          id={inputId}
          name={name}
          type="text"
          inputMode={inputMode}
          autoComplete="off"
          required={!optional}
          placeholder={placeholder}
          maxLength={maxLength}
          value={form[name]}
          onChange={handleChange}
          aria-invalid={errors[name] ? true : undefined}
          aria-describedby={errors[name] ? errorId : undefined}
        />
        {errors[name] && <p className="field-error" id={errorId}>{errors[name]}</p>}
      </div>
    );
  }

  return (
    <form className="product-form" onSubmit={handleSubmit} noValidate>
      {field('name', 'Product name', 'text')}
      {field('price', 'Selling price (₱)', 'decimal')}
      {field('quantity', 'Available quantity', 'numeric')}
      {field('location', 'Product Location (optional)', 'text', {
        optional: true,
        placeholder: 'Refrigerator, Shelf A, or Cabinet B',
        maxLength: 100,
      })}
      <button type="submit" className="primary-button">{submitLabel}</button>
      {onCancel && (
        <button type="button" className="secondary-button" onClick={onCancel}>Cancel</button>
      )}
      <div aria-live="polite">
        {status && <p className={`message ${status.type}`}>{status.text}</p>}
      </div>
    </form>
  );
}

function RestockForm({ product, onRestock, onCancel }) {
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');
  const [saveError, setSaveError] = useState('');
  const isSubmitting = useRef(false); // Blocks a second tap while saving.

  const isWholeNumber = /^\d+$/.test(amount.trim()) && Number(amount) > 0;
  const newQuantity = product.quantity + Number(amount);

  function checkAmount() {
    if (!amount.trim()) return 'Enter the quantity to add.';
    if (!isWholeNumber) return 'Use a whole number, 1 or more (example: 24).';
    if (newQuantity > 1000000) return 'The new quantity must be 1,000,000 or less.';
    return '';
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting.current) return;

    const input = event.currentTarget.elements.namedItem('amount');
    const message = checkAmount();
    setError(message);
    setSaveError('');
    if (message) {
      input.focus();
      return;
    }

    isSubmitting.current = true;
    try {
      onRestock(Number(amount));
    } catch {
      isSubmitting.current = false;
      setSaveError('The restock was not saved. Browser storage may be full, blocked, or damaged.');
    }
  }

  return (
    <form className="product-form" onSubmit={handleSubmit} noValidate>
      <div className="restock-details">
        <strong>{product.name}</strong>
        <span>Current quantity: {product.quantity}</span>
      </div>
      <div className="field">
        <label htmlFor="restock-amount">Quantity to add</label>
        <input
          id="restock-amount"
          name="amount"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          required
          value={amount}
          onChange={(event) => {
            setAmount(event.target.value);
            setError('');
            setSaveError('');
          }}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'restock-error' : undefined}
        />
        {error && <p className="field-error" id="restock-error">{error}</p>}
      </div>
      <p className="new-quantity" aria-live="polite">
        New quantity: <strong>{isWholeNumber && newQuantity <= 1000000 ? newQuantity : '—'}</strong>
      </p>
      <button type="submit" className="primary-button">Confirm Restock</button>
      <button type="button" className="secondary-button" onClick={onCancel}>Cancel</button>
      {saveError && <p className="message error" role="alert">{saveError}</p>}
    </form>
  );
}

export default function Inventory() {
  const [inventory, setInventory] = useState(loadInventory);
  const [selectMode, setSelectMode] = useState(null); // 'edit', 'restock', or null
  const [openView, setOpenView] = useState(null); // { type: 'view' | 'edit' | 'restock', id } or null
  const [notice, setNotice] = useState(null); // { id, text } or null
  const [search, setSearch] = useState(''); // Only filters the screen. Never saved.
  const searchInput = useRef(null);

  // Changes only the products. Sales history is carried over unchanged.
  function saveProducts(changeList) {
    const data = updateData((old) => ({ ...old, products: changeList(old.products) }));
    setInventory({ products: data.products, loadError: false });
  }

  function addProduct(values) {
    saveProducts((products) => [...products, { id: createId(), ...values }]);
    setNotice(null);
    return `${values.name} was added.`;
  }

  // Applies a change to one saved product, keeping its other details.
  function changeProduct(id, getChanges) {
    let updated;
    saveProducts((products) => {
      const current = products.find((item) => item.id === id);
      if (!current) throw new Error('Product no longer exists');
      updated = { ...current, ...getChanges(current) };
      return products.map((item) => (item.id === id ? updated : item));
    });
    setOpenView(null);
    return updated;
  }

  function updateProduct(values) {
    const { id } = changeProduct(openView.id, () => values);
    setNotice({ id, text: 'Changes saved.' });
  }

  function restockProduct(amount) {
    const { id, name, quantity } = changeProduct(
      openView.id,
      (current) => ({ quantity: current.quantity + amount })
    );
    setNotice({ id, text: `${name} was restocked. New quantity: ${quantity}.` });
  }

  function chooseMode(mode) {
    setSelectMode(mode);
    setOpenView(null);
    setNotice(null);
  }

  function selectProduct(id) {
    // A normal tap shows the location; tapping the same product again hides it.
    const isHiding = !selectMode && openView?.id === id;
    setOpenView(isHiding ? null : { type: selectMode ?? 'view', id });
    setSelectMode(null);
    setNotice(null);
  }

  // While editing or restocking, other cards cannot be tapped, so typing isn't lost.
  const isBusy = openView !== null && openView.type !== 'view';

  function productDetails(product) {
    return (
      <>
        <strong>{product.name}</strong>
        <span className="product-price">{formatCentavos(toCentavos(product.price))}</span>
        <span className="product-quantity">Quantity: {product.quantity}</span>
      </>
    );
  }

  function productItem(product) {
    if (openView?.id === product.id && openView.type === 'restock') {
      return (
        <li key={product.id} className="editing">
          <h3>Restock Product</h3>
          <RestockForm
            product={product}
            onRestock={restockProduct}
            onCancel={() => setOpenView(null)}
          />
        </li>
      );
    }

    if (openView?.id === product.id && openView.type === 'edit') {
      return (
        <li key={product.id} className="editing">
          <h3>Edit Product</h3>
          <ProductForm
            idPrefix="edit"
            initialValues={{
              name: product.name,
              price: String(product.price),
              quantity: String(product.quantity),
              location: product.location ?? '',
            }}
            submitLabel="Save Changes"
            errorText="Your changes were not saved. Browser storage may be full, blocked, or damaged."
            onSave={updateProduct}
            onCancel={() => setOpenView(null)}
          />
        </li>
      );
    }

    const showLocation = openView?.id === product.id; // Only 'view' reaches this point.

    return (
      <li key={product.id}>
        {isBusy ? (
          <div className="product-card">{productDetails(product)}</div>
        ) : (
          <button
            type="button"
            className={selectMode ? 'product-card selectable' : 'product-card'}
            aria-expanded={selectMode ? undefined : showLocation}
            onClick={() => selectProduct(product.id)}
          >
            {productDetails(product)}
          </button>
        )}
        {showLocation && (
          <p className="product-location">
            {product.location?.trim() ? `Location: ${product.location.trim()}` : 'Location not set.'}
          </p>
        )}
        {notice?.id === product.id && (
          <p className="message success" role="status">{notice.text}</p>
        )}
      </li>
    );
  }

  const showActions = inventory.products.length > 0 && !isBusy;

  const query = search.trim().toLowerCase();
  // A product being edited or restocked (or just saved) stays visible, even if it doesn't match.
  const visibleProducts = inventory.products.filter((product) =>
    product.name.toLowerCase().includes(query) ||
    (isBusy && openView.id === product.id) ||
    notice?.id === product.id
  );

  function changeSearch(value) {
    setSearch(value);
    setNotice(null);
  }

  function clearSearch() {
    changeSearch('');
    searchInput.current.focus();
  }

  return (
    <>
      <div className="section-heading">
        <h2>Current Stocks</h2>
        {showActions && (
          <div className="heading-actions">
            {selectMode ? (
              <button type="button" className="secondary-button" onClick={() => chooseMode(null)}>Cancel</button>
            ) : (
              <>
                <button type="button" className="secondary-button" onClick={() => chooseMode('edit')}>Edit Products</button>
                <button type="button" className="secondary-button" onClick={() => chooseMode('restock')}>Restock</button>
              </>
            )}
          </div>
        )}
      </div>
      {inventory.products.length > 0 && (
        <div className="field search-field">
          <label htmlFor="product-search">Search products</label>
          <div className="search-row">
            <input
              ref={searchInput}
              id="product-search"
              type="text"
              inputMode="search"
              enterKeyHint="search"
              autoComplete="off"
              placeholder="Search products..."
              value={search}
              onChange={(event) => changeSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') event.currentTarget.blur(); // Closes the phone keyboard.
              }}
            />
            {search && (
              <button type="button" className="secondary-button" aria-label="Clear search" onClick={clearSearch}>Clear</button>
            )}
          </div>
        </div>
      )}
      <div aria-live="polite">
        {selectMode && <p className="select-hint">Select a product to {selectMode}</p>}
      </div>
      {inventory.loadError ? (
        <p className="message error" role="alert">
          Saved products could not be loaded. Browser storage may be blocked or damaged.
        </p>
      ) : inventory.products.length === 0 ? (
        <p className="placeholder">No products yet. Add your first product below.</p>
      ) : visibleProducts.length === 0 ? (
        <div className="placeholder no-results" role="status">
          <p>No products found. Try another search.</p>
          <button type="button" className="secondary-button" onClick={clearSearch}>Show all products</button>
        </div>
      ) : (
        <ul className="product-list">{visibleProducts.map(productItem)}</ul>
      )}

      <h2>Add Product</h2>
      <ProductForm
        idPrefix="add"
        initialValues={emptyForm}
        submitLabel="Add Product"
        errorText="The product was not saved. Browser storage may be full, blocked, or damaged."
        onSave={addProduct}
      />
    </>
  );
}