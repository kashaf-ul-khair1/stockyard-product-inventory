// Creates or resets the admin account. There is no public sign-up.
// Usage (run from your computer, with your Neon connection string):
//   DATABASE_URL="postgresql://..." ADMIN_EMAIL="you@example.com" ADMIN_PASSWORD="a-long-password" npm run create-admin
import bcrypt from 'bcryptjs';
import { neon } from '@neondatabase/serverless';

const email = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const password = String(process.env.ADMIN_PASSWORD || '');

if (!process.env.DATABASE_URL) {
  console.error('Missing DATABASE_URL.');
  process.exit(1);
}
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error('Set ADMIN_EMAIL to a valid email address.');
  process.exit(1);
}
if (password.length < 12) {
  console.error('Set ADMIN_PASSWORD to at least 12 characters.');
  process.exit(1);
}

const hash = await bcrypt.hash(password, 12);
const sql = neon(process.env.DATABASE_URL);
await sql`
  INSERT INTO users (email, password_hash) VALUES (${email}, ${hash})
  ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash`;

console.log(`Admin account saved for ${email}. You can now log in.`);
