# Product Inventory System

A CRUD web app to manage products. Built with Bootstrap 5, jQuery, and jQuery DataTables (all files are in `vendor/`, no CDN), and Vercel serverless functions with a Neon Postgres database.

Developed by YOUR NAME, YOUR PROGRAM AND UNIVERSITY.
(Replace this text in `index.html`, `login.html`, and this README.)

---

## 1. What is in the project

| Path | What it does |
|---|---|
| `index.html`, `landing.js` | Public landing page: product cards, search, category filter. No login needed |
| `login.html`, `login.js` | Admin login page. Success opens `admin.html` |
| `admin.html`, `admin.js` | Admin dashboard (login required): table, add/edit/view/delete, filters, summary, export, print, dark mode |
| `api/public/products.js` | Public read-only product list for the landing page |
| `api/` | Admin API routes (login, logout, session, products). Products routes need login |
| `lib/` | Shared code: database connection, sessions, validation |
| `scripts/create-admin.js` | Creates the admin account |
| `schema.sql` | Tables and 10 sample products with placeholder images |
| `vendor/` | Bootstrap, jQuery, DataTables files (local copies) |
| `tests/unit.test.mjs` | Unit tests (no database needed) |

The 10 product fields are: SKU, Name, Category, Brand, Price, Quantity, Supplier, Color, Size, Description. Each product also has one image. Stock status (In stock, Low stock, Out of stock) is worked out from the quantity.

---

## 2. Requirements

- Node.js 20 or newer (`node -v`)
- A free Neon account: https://neon.tech
- A free Vercel account: https://vercel.com
- Git (optional, but makes deployment easy)

---

## 3. Create the database (Neon)

1. Log in to Neon and create a project. Keep the default database name (`neondb`).
2. Open **Connection Details** and copy the connection string. It looks like:
   `postgresql://USER:PASSWORD@ep-xxxx.region.aws.neon.tech/neondb?sslmode=require`
3. Open **SQL Editor** in Neon.
4. Paste the whole contents of `schema.sql` and click **Run**.
   - If the editor shows an error, run the file in two parts: first the `CREATE TABLE` statements (from the top of the file to the first `INSERT`), then the `INSERT ... ON CONFLICT DO NOTHING;` block at the end.
   - Running it again is safe. It does not create duplicate products.
5. Check that the **products** table has 10 rows and the **users** table is empty.

---

## 4. Create the admin account

There is no public sign-up. You create the admin once, from your computer.

1. Install packages:
   ```
   npm install
   ```
2. Run the admin script. Replace the values with your own. The password must be at least 12 characters.

   **macOS / Linux:**
   ```
   DATABASE_URL="postgresql://USER:PASSWORD@...neon.tech/neondb?sslmode=require" \
   ADMIN_EMAIL="you@example.com" \
   ADMIN_PASSWORD="your-long-password-here" \
   npm run create-admin
   ```

   **Windows PowerShell:**
   ```
   $env:DATABASE_URL="postgresql://USER:PASSWORD@...neon.tech/neondb?sslmode=require"
   $env:ADMIN_EMAIL="you@example.com"
   $env:ADMIN_PASSWORD="your-long-password-here"
   npm run create-admin
   ```
3. You should see `Admin account saved for you@example.com`.

The password is stored only as a bcrypt hash. Running the script again with a new password changes the password for that email. To change the password, run step 2 again with the new password.

---

## 5. Create the session secret

Sessions are signed with a secret key. Make a random one:

```
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Keep this value private. If you change it, everyone is logged out.

---

## 6. Run it on your computer

1. Install the Vercel CLI once: `npm install -g vercel`
2. Link the folder to a Vercel project: `vercel link` (answer the questions, or create a new project).
3. Copy `.env.example` to `.env.local` and fill in `DATABASE_URL` and `SESSION_SECRET`.
4. Start the app: `npm run dev`
5. Open the address shown (usually `http://localhost:3000`). You see the public landing page. Click **Admin login**, then log in with the admin account.

Notes for local development:
- Locally the site uses HTTP, so the session cookie is not marked `Secure`. The browser only sends `Secure` cookies over HTTPS. Vercel always uses HTTPS, so the live site is fine.

---

## 7. Deploy to Vercel (first time)

1. Push the folder to GitHub (or GitLab / Bitbucket). Do not push `.env.local`.
2. In Vercel, click **Add New > Project** and import the repository.
3. Framework preset: **Other**. Build command and output directory: leave empty.
4. Open **Settings > Environment Variables** and add:
   - `DATABASE_URL` = your Neon connection string
   - `SESSION_SECRET` = the random string from section 5
5. Click **Deploy**.
6. Open the live address and log in with your admin account.

Alternative without GitHub: run `vercel --prod` in the project folder and answer the questions.

---

## 8. Redeploy after changes

- **Code changes:** commit and push to GitHub. Vercel deploys automatically. Without GitHub, run `vercel --prod` again.
- **Environment variable changes:** change them in Vercel, then go to **Deployments**, open the latest one, and click **Redeploy**. Changes do not apply until you redeploy.
- **Database changes:** run the new SQL in the Neon SQL Editor. Do not put database changes in the deployment.
- **Admin password change:** run `npm run create-admin` again with the new password (section 4).

---

## 9. Security notes

- Passwords are stored as bcrypt hashes. The app never stores plain passwords.
- The session cookie is `HttpOnly` (JavaScript cannot read it), `SameSite=Lax`, and signed with `SESSION_SECRET`. It lasts 8 hours.
- Every product route checks the session first and returns 401 if it is missing.
- SQL queries use parameters (`${value}` in the tagged template), never string joins.
- All text is escaped when shown, so typed HTML does not run.
- Images are checked on the server by their file signature (magic bytes), not only by the file label. Only JPG, PNG, and WebP are accepted, and each image must be under 500 KB.
- Login errors do not say whether the email exists.

---

## 10. Limits you should know about

- Images are stored in the database as text (base64). This is simple and meets the spec, but a large catalog (thousands of products) would make the database and the product list slow. For that, store images in object storage such as Vercel Blob.
- The product list loads all products in one request. This is fine for a few hundred items.
- The login page has no rate limit. Add one before using this with real customers.

---

## 11. Test report

Tested on: the build machine, with Node 22 (no Neon database, no Vercel account, no browser).

| Test | Result | How |
|---|---|---|
| Session token: round trip | Passed | Unit test |
| Session token: tampered or expired token is rejected | Passed | Unit test |
| Product validation: required fields, price, quantity, category | Passed | Unit test |
| HTML in text is stored as plain text | Passed | Unit test |
| Image: type check by file signature, size limit | Passed | Unit test |
| Server files and front-end scripts have valid syntax | Passed | `node --check` |
| Front-end files load only local libraries (no CDN) | Passed | Search of the files |
| **Login and logout** | **Not tested** | Needs a live Neon database and a browser |
| **Add, edit, delete** | **Not tested** | Needs a live database and a browser |
| **Image upload and browser resize to under 500 KB** | **Not tested** | Needs a browser |
| **Search, sorting, pagination, status filters** | **Not tested** | Needs a browser (DataTables runs in the browser) |
| **CSV export, print, dark mode** | **Not tested** | Needs a browser |
| **Responsive layout on phone and tablet** | **Not tested** | Needs a browser |
| **Deployment on Vercel** | **Not tested** | Needs a Vercel account |

To run the manual tests, follow sections 3 to 6, then check each row above in the browser. Record the result and any error message you see.

---

## 12. Troubleshooting

| Problem | Fix |
|---|---|
| "DATABASE_URL is not set" | Add the variable to `.env.local` (local) or Vercel settings (live), then redeploy. |
| "SESSION_SECRET must be set..." | Set it to a random string of 32 or more characters. |
| Login always says wrong email or password | Run `npm run create-admin` again. Check the email spelling. |
| Logged out on every page | Check that `SESSION_SECRET` has not changed since you logged in. Check that cookies are allowed. |
| Image rejected as "does not match its image type" | Re-save the picture as JPG, PNG, or WebP and try again. |
| "This SKU already exists" | SKUs must be unique. Choose another SKU. |
