import bcrypt from 'bcryptjs';
import { sql } from '../lib/db.js';
import { makeToken, setSessionCookie } from '../lib/auth.js';
import { readBody } from '../lib/http.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const body = readBody(req);
  const email = String(body.email ?? '').trim().toLowerCase().slice(0, 255);
  const password = String(body.password ?? '');

  const fields = {};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fields.email = 'Enter a valid email address.';
  if (!password) fields.password = 'Enter your password.';
  if (Object.keys(fields).length) {
    return res.status(422).json({ error: 'Please fix the highlighted fields.', fields });
  }

  try {
    const rows = await sql()`SELECT id, email, password_hash FROM users WHERE email = ${email} LIMIT 1`;
    const user = rows[0];
    // Same message for "no such user" and "wrong password", so attackers cannot tell which one.
    const valid = user ? await bcrypt.compare(password, user.password_hash) : false;
    if (!valid) {
      return res.status(401).json({ error: 'Wrong email or password.' });
    }

    const token = makeToken({ uid: user.id, email: user.email });
    setSessionCookie(req, res, token);
    return res.status(200).json({ ok: true, email: user.email });
  } catch (err) {
    console.error('[login]', err);
    return res.status(500).json({ error: 'Server error. Please try again.' });
  }
}
