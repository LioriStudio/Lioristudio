# Liori Studio MVP

Liori Studio is a Next.js App Router MVP for a high-end press-on nails studio. It includes customer accounts, product browsing, checkout, manual Alipay QR payment confirmation, customer order center, and an ADMIN-only dashboard.

Customer prices are shown only after login. Registration currently asks for email, nickname, country, and password. Countries are Philippines, Malaysia, and Other; product prices are managed separately in PHP, MYR, and USD. Customers can manage phone and multiple shipping addresses from My Account. Customers choose size and quantity, add items to cart, then checkout multiple products in one order. At checkout, the site converts the cart local subtotal into RMB, adds RMB shipping, and shows the Alipay RMB amount.

## 1. Install dependencies

```bash
npm install
```

## 2. Initialize the database

The project uses SQLite for local MVP testing.

```bash
npm run db:init
```

This creates the local SQLite file, syncs the Prisma schema, and loads the default admin plus base currency settings. It does not create demo products, so the store starts clean.

## 3. Run the development server

```bash
npm run dev
```

Open `http://localhost:3000`.

## 4. Default admin account

```text
email: admin@lioristudio.com
password: admin123456
```

Customers created from `/register` are always `CUSTOMER`. Admin accounts are created only by the seed script.

## 5. Replace payment and contact QR codes

Login as admin and open:

```text
/admin/settings
```

Upload the Alipay, WeChat, and WhatsApp QR images from the QR settings panel. The MVP stores them under:

```text
public/qr/payment
public/qr/contact
```

If a QR image is missing, the customer page shows a placeholder and upload instruction.

## 5.1. Update exchange rates and shipping

Login as admin and open:

```text
/admin/settings
```

Set:

```text
1 CNY = PHP exchange rate
PHP-country shipping fee in CNY
1 CNY = MYR exchange rate
MYR-country shipping fee in CNY
1 CNY = USD exchange rate
Other-country shipping fee in CNY
```

New orders snapshot the exchange rate, converted RMB product amount, RMB shipping fee, and final Alipay RMB amount.

## 6. Upload product images

Login as admin, open `/admin/products`, then create or edit a product. Main images and gallery images are uploaded into:

Each product requires three local prices:

```text
Philippines Price: PHP
Malaysia Price: MYR
Other Price: USD
```

Each product also has per-size stock controls for `XS`, `S`, `M`, `L`, and `Custom`. Sizes with stock `0` appear sold out on the customer product page and cannot be selected. Cart quantity increases are capped by the current size stock, but cart items do not reserve inventory.

Inventory is locked only when a customer checks out and an order is created. If current stock is no longer enough at checkout, the customer is shown which product and size needs a quantity update. New waiting-for-payment orders show a `Payment time left: HH:MM:SS` countdown for 30 minutes. If no payment screenshot is uploaded before the countdown ends, the order is cancelled and its stock is returned.

```text
public/uploads/products
```

Payment screenshots are saved into:

```text
public/uploads/payments
```

Allowed upload types are `jpg`, `jpeg`, `png`, and `webp`. Each file is limited to 5MB.

## 7. Deployment notes

SQLite is convenient for MVP and local testing, but production should use PostgreSQL.

Uploaded images are stored locally for MVP. For production, move images to S3, Cloudflare R2, Supabase Storage, or another object storage service.

The Alipay QR flow is a manual collection mode. Customers upload payment screenshots, and the admin reviews them manually. No Alipay API is connected.

Admin member management is available at `/admin/members`. It shows customer nickname, email, phone, country, saved addresses, order count, and total order amount in RMB.

Member passwords are stored as secure hashes and cannot be viewed as plain text. The admin member list shows this as `Stored securely`.

Admins can archive customer accounts from `/admin/members`. Archiving removes the customer from the active frontend account pool, releases their email for new registration, and keeps historical profile/order records in the Archived tab. Archived accounts can be restored only when the email has not been registered again.

Admins can export Excel-compatible `.xls` files from member lists, order lists, and individual member order details.

Inventory is reduced when a cart is checked out into an order. If a payment is rejected, the order stock is returned. If a customer deletes an order that is still waiting for payment, payment submitted, or rejected, the order is removed and its item stock is returned. Approved, in-transit, and completed orders never return stock through customer deletion, account archiving, or restoration.

When an admin marks an approved order as shipped, the customer sees it as `In transit` with a 7-day delivery confirmation countdown. The customer can click `Received`, or the order becomes `Completed` automatically after the countdown expires.

Before production, set a long random `AUTH_SECRET`, switch `DATABASE_URL`, set `COOKIE_SECURE=true` for HTTPS deployment, and run Prisma migration commands for the production database. Keep `COOKIE_SECURE=false` for local `http://localhost` testing.

## 8. Clean client testing handoff

The `TEST` folder contains a handoff summary, deployment checklist, feature map, and clean-data report for GitHub upload and client testing.
