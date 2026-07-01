# Liori Studio Test Handoff

This folder collects the information needed to upload the current Liori Studio MVP to a GitHub repository and let a client test it from a clean state.

The complete clean project source code for GitHub upload is in this `liori-studio-github` project folder.

## Current Status

- Project: Liori Studio press-on nails independent store MVP.
- Framework: Next.js App Router, TypeScript, Tailwind CSS.
- Database for MVP: SQLite through Prisma ORM.
- Upload storage for MVP: local `public` folders.
- Payment mode: manual Alipay QR payment with admin screenshot review.
- Customer-facing UI text: English.
- Admin-facing UI text: English.

## Clean Test State

The local test data has been cleaned for handoff:

- Demo products removed.
- Customer users removed.
- Orders removed.
- Cart items removed.
- Saved addresses removed.
- Support tickets removed.
- Sessions removed.
- Password reset tokens removed.
- Payment screenshots removed.
- Product upload images removed.
- Uploaded QR images removed.

One default admin account is kept so the client can enter the dashboard:

```text
email: admin@lioristudio.com
password: admin123456
```

After login, the admin can change this password from:

```text
/admin/settings
```

## Client Test Flow

1. Login as admin.
2. Open `Settings`.
3. Set exchange rates and shipping fees.
4. Upload Alipay, WeChat, and WhatsApp QR images.
5. Open `Products`.
6. Add real products, images, prices, sizes, and inventory.
7. Register a customer account from the storefront.
8. Add products to cart and checkout.
9. Upload a payment screenshot.
10. Review the order in admin, approve payment, add tracking, and mark shipment progress.

## GitHub Upload Notes

Upload the project source files to GitHub, but do not upload local runtime folders or private data:

- Do not upload `node_modules`.
- Do not upload `.next`.
- Do not upload `.env`.
- Do not upload `prisma/dev.db`.
- Do not upload local uploaded product images.
- Do not upload local payment screenshots.
- Do not upload real QR images.

The `.gitignore` file already excludes these runtime and private files.

## Required Environment Variables

Use `.env.example` as the template.

```text
DATABASE_URL="file:./prisma/dev.db"
AUTH_SECRET="replace-with-a-long-random-production-secret"
COOKIE_SECURE=false
```

For HTTPS deployment, set:

```text
COOKIE_SECURE=true
```

Use a long random value for `AUTH_SECRET` before client testing or production.

## Local Test Commands

```bash
npm install
npm run db:init
npm run dev
```

Open:

```text
http://localhost:3000
```

For the local preview used in this workspace:

```bash
npm run preview:restart
```

Open:

```text
http://localhost:3001
```
