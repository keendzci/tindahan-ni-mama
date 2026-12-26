import React, { useState } from 'react';
import { formatCentavos, loadData } from './storage.js';
import './Analytics.css';

const dateFormat = new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeStyle: 'short' });

// Checks that a saved sale has everything this screen shows.
function isValidSale(sale) {
  return Boolean(sale) && !Number.isNaN(Date.parse(sale.createdAt)) &&
    Number.isInteger(sale.totalCentavos) && Array.isArray(sale.items) &&
    sale.items.every(
      (item) => item && typeof item.name === 'string' &&
        Number.isInteger(item.quantity) &&
        Number.isInteger(item.unitPriceCentavos) &&
        Number.isInteger(item.subtotalCentavos)
    );
}

// Only reads data. Nothing on this screen changes what is saved.
function loadSales() {
  try {
    const { sales } = loadData();
    if (!sales.every(isValidSale)) throw new Error('Saved sales are damaged');
    const newestFirst = [...sales].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    return { sales: newestFirst, loadError: false };
  } catch {
    return { sales: [], loadError: true };
  }
}

export default function Analytics() {
  const [history] = useState(loadSales); // Loads fresh each time this screen opens.

  return (
    <>
      <h2>Sale History</h2>
      {history.loadError ? (
        <p className="message error" role="alert">
          Sale history could not be loaded. Browser storage may be blocked or damaged.
        </p>
      ) : history.sales.length === 0 ? (
        <p className="placeholder">No sales recorded yet.</p>
      ) : (
        <ul className="sale-list">
          {history.sales.map((sale) => (
            <li key={sale.id} className="sale-card">
              <h3>
                <time dateTime={sale.createdAt}>{dateFormat.format(new Date(sale.createdAt))}</time>
              </h3>
              <ul className="sale-items">
                {sale.items.map((item) => (
                  <li key={item.productId}>
                    <strong>{item.name}</strong>
                    <span>{item.quantity} × {formatCentavos(item.unitPriceCentavos)}</span>
                    <span>Subtotal: {formatCentavos(item.subtotalCentavos)}</span>
                  </li>
                ))}
              </ul>
              <p className="sale-total">
                <span>Total</span>
                <strong>{formatCentavos(sale.totalCentavos)}</strong>
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}