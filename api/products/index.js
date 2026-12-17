import { sql, toClient } from '../../lib/db.js';
import { requireUser } from '../../lib/auth.js';
import { validateProduct, validateImage } from '../../lib/validate.js';
import { readBody } from '../../lib/http.js';

export default async function handler(req, res) {
  if (!requireUser(req, res)) return;

  try {
    if (req.method === 'GET') {
      const rows = await sql()`
        SELECT id, sku, product_name, category, brand, price, quantity, supplier_name,
               color, size, description, image, created_at, updated_at
          FROM products
         ORDER BY id DESC`;
      return res.status(200).json({ products: rows.map(toClient) });
    }

    if (req.method === 'POST') {
      const body = readBody(req);
      const { data, errors } = validateProduct(body);
      const img = validateImage(body.image);
      if (img.error) errors.image = img.error;
      if (Object.keys(errors).length) {
        return res.status(422).json({ error: 'Please fix the highlighted fields.', fields: errors });
      }

      try {
        const rows = await sql()`
          INSERT INTO products
            (sku, product_name, category, brand, price, quantity, supplier_name,
             color, size, description, image)
          VALUES
            (${data.sku}, ${data.product_name}, ${data.category}, ${data.brand},
             ${data.price}, ${data.quantity}, ${data.supplier_name}, ${data.color},
             ${data.size}, ${data.description}, ${img.value})
          RETURNING id`;
        return res.status(201).json({ id: rows[0].id });
      } catch (err) {
        if (err.code === '23505') {
          return res.status(409).json({
            error: 'This SKU already exists.',
            fields: { sku: 'This SKU is already used by another product.' },
          });
        }
        throw err;
      }
    }

    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  } catch (err) {
    console.error('[products]', err);
    return res.status(500).json({ error: 'Server error. Please try again.' });
  }
}
