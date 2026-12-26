import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

const pages = [
  { id: 'home', label: 'Home', icon: '⌂' },
  { id: 'inventory', label: 'Inventory', icon: '▦' },
  { id: 'sell', label: 'Sell', icon: '＋' },
  { id: 'analytics', label: 'Analytics', icon: '▥' },
];

const descriptions = {
  inventory: 'Your products and available stock will appear here.',
  sell: 'Record customer purchases and update stock here.',
  analytics: 'Your sales summaries and best-selling products will appear here.',
};

function App() {
  const [active, setActive] = useState('home');
  const current = pages.find((page) => page.id === active);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-mark" aria-hidden="true">T</div>
        <div><strong>Tindahan ni Mama</strong><span>Store management</span></div>
      </header>
      <main>
        {active === 'home' ? (
          <>
            <p className="eyebrow">STORE DASHBOARD</p>
            <h1>Welcome, Ma!</h1>
            <p className="intro">Here’s your store at a glance.</p>
            <section className="summary" aria-label="Today's sales">
              <span>Today’s sales</span>
              <strong>₱0.00</strong>
              <small>Sales will appear here once recording is enabled.</small>
            </section>
            <h2>Quick access</h2>
            <div className="quick-actions">
              <button onClick={() => setActive('inventory')}>View inventory <span aria-hidden="true">→</span></button>
              <button onClick={() => setActive('sell')}>Go to sell <span aria-hidden="true">→</span></button>
            </div>
          </>
        ) : (
          <>
            <p className="eyebrow">STORE MANAGEMENT</p>
            <h1>{current.label}</h1>
            <p className="intro">{descriptions[active]}</p>
            <section className="placeholder"><span aria-hidden="true">{current.icon}</span><p>This screen is ready for the next development step.</p></section>
          </>
        )}
      </main>
      <nav className="bottom-nav" aria-label="Main navigation">
        {pages.map((page) => (
          <button key={page.id} onClick={() => setActive(page.id)} aria-current={active === page.id ? 'page' : undefined}>
            <span className="nav-icon" aria-hidden="true">{page.icon}</span>{page.label}
          </button>
        ))}
      </nav>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
