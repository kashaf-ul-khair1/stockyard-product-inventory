import { neon } from '@neondatabase/serverless';

// Returns a tagged-template SQL function. Every ${value} is sent as a
// separate parameter, so user input is never pasted into the SQL text.
export function sql() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not set');
  }
  return neon(process.env.DATABASE_URL);
}

// Converts Postgres rows into plain JSON-friendly objects.
export function toClient(row) {
  return {
    id: row.id,
    sku: row.sku,
    product_name: row.product_name,
    category: row.category,
    brand: row.brand ?? '',
    price: Number(row.price),
    quantity: Number(row.quantity),
    supplier_name: row.supplier_name ?? '',
    color: row.color ?? '',
    size: row.size ?? '',
    description: row.description ?? '',
    image: row.image ?? null,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}
