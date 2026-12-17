import { sql } from '../../lib/db.js';

// Public, read-only list for the landing page. No login needed.
// Only the fields a shopper needs are sent (no SKU, supplier, or cost-related fields).
export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  try {
    const rows = await sql()`
      SELECT id, product_name, category, brand, price, quantity, image
        FROM products
       ORDER BY product_name ASC`;

    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({
      products: rows.map((r) => ({
        id: r.id,
        product_name: r.product_name,
        category: r.category,
        brand: r.brand ?? '',
        price: Number(r.price),
        quantity: Number(r.quantity),
        image: r.image ?? null,
      })),
    });
  } catch (err) {
    console.error('[public products]', err);
    return res.status(503).json({ error: 'The product list is not available right now. Please try again later.' });
  }
}
