// Unit tests for code that does not need a database.
// Run with: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
process.env.SESSION_SECRET = 'test-secret-that-is-at-least-32-characters-long';

const { makeToken, readToken } = await import('../lib/auth.js');
const { validateProduct, validateImage, MAX_IMAGE_BYTES } = await import('../lib/validate.js');

const goodProduct = {
  sku: 'ELC-1001', product_name: 'Headphones', category: 'Electronics',
  brand: 'SoundCore', price: '79.99', quantity: '42', supplier_name: 'Tech',
  color: 'Black', size: 'One Size', description: 'Nice',
};

test('session token round-trips', () => {
  const t = makeToken({ uid: 1, email: 'a@b.co' });
  const data = readToken(t);
  assert.equal(data.email, 'a@b.co');
});

test('tampered session token is rejected', () => {
  const t = makeToken({ uid: 1, email: 'a@b.co' });
  const [body, sig] = t.split('.');
  const forged = Buffer.from(JSON.stringify({ uid: 1, email: 'evil@x.co', exp: Date.now() + 99999 })).toString('base64url');
  assert.equal(readToken(`${forged}.${sig}`), null);
  assert.equal(readToken(`${body}x.${sig}`), null);
  assert.equal(readToken(undefined), null);
});

test('valid product passes', () => {
  const { errors, data } = validateProduct(goodProduct);
  assert.deepEqual(errors, {});
  assert.equal(data.quantity, 42);
  assert.equal(data.price, '79.99');
});

test('negative price and fractional quantity are rejected', () => {
  const { errors } = validateProduct({ ...goodProduct, price: '-1', quantity: '2.5' });
  assert.ok(errors.price);
  assert.ok(errors.quantity);
});

test('required fields and unknown category are rejected', () => {
  const { errors } = validateProduct({ ...goodProduct, product_name: '', category: 'Cars' });
  assert.ok(errors.product_name);
  assert.ok(errors.category);
});

test('HTML in text fields is stored as plain text (escaped on output)', () => {
  const { data } = validateProduct({ ...goodProduct, product_name: '<img src=x onerror=alert(1)>' });
  assert.equal(data.product_name, '<img src=x onerror=alert(1)>');
});

test('image: JPEG magic bytes accepted, wrong content rejected', () => {
  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1]);
  assert.equal(validateImage('data:image/jpeg;base64,' + jpeg.toString('base64')).error, undefined);
  const fake = Buffer.from('<script>alert(1)</script>');
  assert.ok(validateImage('data:image/jpeg;base64,' + fake.toString('base64')).error);
});

test('image: non-image types and oversized images are rejected', () => {
  assert.ok(validateImage('data:image/svg+xml;base64,PHN2Zz4=').error);
  const big = Buffer.alloc(MAX_IMAGE_BYTES + 1, 0xff);
  assert.ok(validateImage('data:image/png;base64,' + big.toString('base64')).error);
});

test('image: empty value means no change', () => {
  assert.equal(validateImage(null).value, null);
});
