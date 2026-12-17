import { sql, toClient } from '../../lib/db.js';
import { requireUser } from '../../lib/auth.js';
import { validateProduct, validateImage } from '../../lib/validate.js';
import { readBody } from '../../lib/http.js';

export default async function handler(req, res) {
  if (!requireUser(req, res)) return;

  const id = Number(req.query.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ error: 'Invalid product id.' });
  }

  try {
    if (req.method === 'GET') {
      const rows = await sql()`
        SELECT id, sku, product_name, category, brand, price, quantity, supplier_name,
               color, size, description, image, created_at, updated_at
          FROM products WHERE id = ${id}`;
      if (!rows[0]) return res.status(404).json({ error: 'Product not found.' });
      return res.status(200).json({ product: toClient(rows[0]) });
    }

    if (req.method === 'PUT') {
      const body = readBody(req);
      const { data, errors } = validateProduct(body);
      const img = validateImage(body.image); // null means "keep the current image"
      if (img.error) errors.image = img.error;
      if (Object.keys(errors).length) {
        return res.status(422).json({ error: 'Please fix the highlighted fields.', fields: errors });
      }

      try {
        const rows = await sql()`
          UPDATE products SET
            sku = ${data.sku},
            product_name = ${data.product_name},
            category = ${data.category},
            brand = ${data.brand},
            price = ${data.price},
            quantity = ${data.quantity},
            supplier_name = ${data.supplier_name},
            color = ${data.color},
            size = ${data.size},
            description = ${data.description},
            image = COALESCE(${img.value}::text, image),
            updated_at = NOW()
          WHERE id = ${id}
          RETURNING id`;
        if (!rows[0]) return res.status(404).json({ error: 'Product not found.' });
        return res.status(200).json({ ok: true });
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

    if (req.method === 'DELETE') {
      const rows = await sql()`DELETE FROM products WHERE id = ${id} RETURNING id`;
      if (!rows[0]) return res.status(404).json({ error: 'Product not found.' });
      return res.status(200).json({ ok: true });
    }

    res.setHeader('Allow', 'GET, PUT, DELETE');
    return res.status(405).json({ error: 'Method not allowed.' });
  } catch (err) {
    console.error('[product]', err);
    return res.status(500).json({ error: 'Server error. Please try again.' });
  }
}
