import { currentUser } from '../lib/auth.js';

export default function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed.' });
  }
  const user = currentUser(req);
  return res.status(200).json({
    logged_in: Boolean(user),
    email: user ? user.email : null,
  });
}
