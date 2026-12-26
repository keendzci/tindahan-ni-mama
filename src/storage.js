// All reading and writing of store data happens here.
// Products and sales share one record, so one setItem call saves both or neither.
const STORAGE_KEY = 'tindahan-products';

const pesoFormat = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });

export const toCentavos = (pesos) => Math.round(pesos * 100);
export const formatCentavos = (centavos) => pesoFormat.format(centavos / 100);
export const createId = () => `${Date.now()}-${Math.random().toString(36).slice(2)}`;

// An error whose message is safe to show to the user.
export class SaleError extends Error {}

// Throws if storage is blocked or the data is damaged.
export function loadData() {
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (saved === null) return { version: 2, products: [], sales: [] };

  const parsed = JSON.parse(saved);
  // The old format was only a list of products.
  const data = Array.isArray(parsed) ? { version: 2, products: parsed, sales: [] } : parsed;

  const isValid = data && data.version === 2 && Array.isArray(data.sales) &&
    Array.isArray(data.products) && data.products.every(
      (item) => item && typeof item.name === 'string' &&
        Number.isFinite(item.price) && Number.isInteger(item.quantity)
    );
  if (!isValid) throw new Error('Saved store data is damaged');
  return data;
}

// Reads the latest data, applies a change, and saves it in a single write.
export function updateData(change) {
  const next = change(loadData());
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
}

// cart is a list of { productId, quantity }. expectedTotal is the total shown on screen.
export function recordSale(cart, expectedTotal) {
  return updateData((data) => {
    if (cart.length === 0) throw new SaleError('Your cart is empty.');

    const items = cart.map(({ productId, quantity }) => {
      const product = data.products.find((item) => item.id === productId);
      if (!product) throw new SaleError('A product in your cart no longer exists.');
      if (!Number.isInteger(quantity) || quantity < 1) {
        throw new SaleError(`Enter a valid quantity for ${product.name}.`);
      }
      if (quantity > product.quantity) {
        throw new SaleError(`Not enough stock for ${product.name}. Only ${product.quantity} left.`);
      }
      const unitPriceCentavos = toCentavos(product.price);
      return {
        productId,
        name: product.name,
        unitPriceCentavos,
        quantity,
        subtotalCentavos: unitPriceCentavos * quantity,
      };
    });

    const totalCentavos = items.reduce((sum, item) => sum + item.subtotalCentavos, 0);
    if (totalCentavos !== expectedTotal) {
      throw new SaleError('A price has changed. Check the new total, then confirm again.');
    }

    const products = data.products.map((product) => {
      const sold = items.find((item) => item.productId === product.id);
      return sold ? { ...product, quantity: product.quantity - sold.quantity } : product;
    });
    const sale = { id: createId(), createdAt: new Date().toISOString(), items, totalCentavos };

    return { ...data, products, sales: [...data.sales, sale] };
  });
}