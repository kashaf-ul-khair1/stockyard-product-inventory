export const CATEGORIES = ['Electronics', 'Clothing', 'Accessories', 'Home Appliances', 'Beauty', 'Other'];
export const MAX_IMAGE_BYTES = 500 * 1024; // 500 KB

const clean = (v, max) => String(v ?? '').trim().slice(0, max);

// Validates the 10 product fields. Returns { data, errors }.
export function validateProduct(body) {
  const errors = {};
  const data = {};

  data.sku = clean(body.sku, 40);
  if (!/^[A-Za-z0-9-]{3,40}$/.test(data.sku)) {
    errors.sku = 'SKU must be 3 to 40 letters, numbers, or dashes.';
  }

  data.product_name = clean(body.product_name, 150);
  if (!data.product_name) errors.product_name = 'Product name is required.';

  data.category = clean(body.category, 50);
  if (!CATEGORIES.includes(data.category)) errors.category = 'Choose a category from the list.';

  data.brand = clean(body.brand, 100);
  data.supplier_name = clean(body.supplier_name, 150);
  data.color = clean(body.color, 60);
  data.size = clean(body.size, 60);
  data.description = clean(body.description, 2000);

  const price = String(body.price ?? '').trim();
  if (!price) {
    errors.price = 'Price is required.';
  } else if (!/^\d{1,9}(\.\d{1,2})?$/.test(price)) {
    errors.price = 'Price must be 0 or more, with up to 2 decimal places.';
  } else {
    data.price = price;
  }

  const qty = String(body.quantity ?? '').trim();
  if (qty === '') {
    errors.quantity = 'Quantity is required.';
  } else if (!/^\d{1,9}$/.test(qty)) {
    errors.quantity = 'Quantity must be a whole number, 0 or more.';
  } else {
    data.quantity = Number(qty);
  }

  return { data, errors };
}

// Checks an image sent as a base64 data URL. The server checks the real file
// signature (magic bytes), not just the label the browser sent.
export function validateImage(value) {
  if (value === undefined || value === null || value === '') return { value: null };
  if (typeof value !== 'string') return { error: 'Invalid image data.' };

  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!m) return { error: 'Only JPG, PNG, or WebP images are allowed.' };

  const bytes = Buffer.from(m[2], 'base64');
  if (bytes.length > MAX_IMAGE_BYTES) return { error: 'Image must be under 500 KB.' };

  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isPng = bytes.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  const isWebp = bytes.subarray(0, 4).toString('latin1') === 'RIFF' &&
                 bytes.subarray(8, 12).toString('latin1') === 'WEBP';
  const ok = (m[1] === 'image/jpeg' && isJpeg) || (m[1] === 'image/png' && isPng) ||
             (m[1] === 'image/webp' && isWebp);
  if (!ok) return { error: 'The file content does not match its image type.' };

  return { value };
}
