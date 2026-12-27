import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css'; // Shared styles load first so page styles can adjust them.
import Analytics from './Analytics.jsx';
import Inventory from './Inventory.jsx';
import Sell from './Sell.jsx';

// A small wrapper so all icons share the same size and line style.
function Icon({ children }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
}

const pages = [
  { id: 'home', label: 'Home', icon: <Icon><path d="M3 11.5 12 4l9 7.5" /><path d="M5.5 10v10h13V10" /><path d="M10 20v-5h4v5" /></Icon> },
  { id: 'inventory', label: 'Inventory', icon: <Icon><path d="M12 3 4 7v10l8 4 8-4V7z" /><path d="m4 7 8 4 8-4" /><path d="M12 11v10" /></Icon> },
  { id: 'sell', label: 'Sell', icon: <Icon><path d="M3 4h2.5l2 11h10l2.5-8H6" /><circle cx="9" cy="19.5" r="1.3" /><circle cx="17" cy="19.5" r="1.3" /></Icon> },
  { id: 'analytics', label: 'Analytics', icon: <Icon><path d="M4 4v16h16" /><path d="M8.5 16v-4M13 16V8M17.5 16v-6" /></Icon> },
];

const descriptions = {
  inventory: 'Add products and check your available stock.',
  sell: 'Add products to the cart, then confirm the sale.',
  analytics: 'Look back at your recorded sales.',
};

function App() {
  const [active, setActive] = useState('home');
  const [cart, setCart] = useState([]); // Kept here so it survives switching screens.
  const current = pages.find((page) => page.id === active);
  const iconFor = (id) => pages.find((page) => page.id === id).icon;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 32 32" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M7 14v12h18V14M13 26v-7h6v7" stroke="#fff" />
            <path d="M5 13 8 6h16l3 7z" fill="#c58a35" stroke="#c58a35" />
          </svg>
        </div>
        <div><strong>Tindahan ni Mama</strong><span>Store management</span></div>
      </header>
      <main>
        {active === 'home' ? (
          <>
            <h1>Welcome, Ma!</h1>
            <p className="intro">Here’s your store at a glance.</p>
            <section className="summary" aria-labelledby="sales-title">
              <h2 id="sales-title">Today’s sales</h2>
              <strong>₱0.00</strong>
              <p>Not connected to your sales yet. Recorded sales are in Analytics.</p>
            </section>
            <h2>Quick access</h2>
            <div className="quick-actions">
              <button type="button" onClick={() => setActive('sell')}>
                {iconFor('sell')}
                Record sale
                <span className="action-arrow" aria-hidden="true">→</span>
              </button>
              <button type="button" onClick={() => setActive('inventory')}>
                {iconFor('inventory')}
                View inventory
                <span className="action-arrow" aria-hidden="true">→</span>
              </button>
            </div>
          </>
        ) : (
          <>
            <h1>{current.label}</h1>
            <p className="intro">{descriptions[active]}</p>
            {active === 'inventory' && <Inventory />}
            {active === 'sell' && <Sell cart={cart} setCart={setCart} />}
            {active === 'analytics' && <Analytics />}
          </>
        )}
      </main>
      <nav className="bottom-nav" aria-label="Main navigation">
        {pages.map((page) => (
          <button type="button" key={page.id} onClick={() => setActive(page.id)} aria-current={active === page.id ? 'page' : undefined}>
            {page.icon}{page.label}
          </button>
        ))}
      </nav>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);