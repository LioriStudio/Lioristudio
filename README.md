# Liori Studio

Liori Studio is a Next.js App Router MVP for a high-end press-on nails studio.

It includes:

- Customer registration and login
- Country-based product pricing
- Product catalog and cart
- Checkout with RMB Alipay payment amount
- Manual payment screenshot upload
- Customer order center
- Admin product management
- Admin member management
- Admin order review
- QR code management
- Support tickets
- Privacy and cookie consent

## Local Setup

```bash
npm install
npm run db:init
npm run dev
```

Open:

```text
http://localhost:3000
```

## Default Admin

```text
email: admin@lioristudio.com
password: admin123456
```

Change this password immediately after first login.

## Render Deployment

Use this project as a Render **Web Service**, not a Static Site.

Detailed Render deployment steps are in:

```text
RENDER_DEPLOY.md
```

## MVP Storage Notes

This MVP uses SQLite and local file uploads.

For free Render testing, this project can use temporary `/tmp` storage. Data and uploaded images can disappear after restart or redeploy.

For stable Render testing, use a paid Web Service with a Persistent Disk so SQLite data and uploaded images can survive restarts and redeploys.

For production, migrate to PostgreSQL and object storage such as S3, Cloudflare R2, Supabase Storage, or a similar service.
