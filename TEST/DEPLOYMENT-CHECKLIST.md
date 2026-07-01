# Deployment Checklist

## Before Uploading To GitHub

- Confirm `.env` is not uploaded.
- Confirm `prisma/dev.db` is not uploaded.
- Confirm `.next` is not uploaded.
- Confirm `node_modules` is not uploaded.
- Confirm `public/uploads/products` contains only `.gitkeep`.
- Confirm `public/uploads/payments` contains only `.gitkeep`.
- Confirm `public/qr/payment` contains only `.gitkeep`.
- Confirm `public/qr/contact` contains only `.gitkeep`.

## After Pulling From GitHub

1. Create `.env` from `.env.example`.
2. Set a strong `AUTH_SECRET`.
3. Run `npm install`.
4. Run `npm run db:init`.
5. Run `npm run build`.
6. Run `npm run dev` or deploy to the chosen hosting platform.

## Admin Setup

Login with:

```text
admin@lioristudio.com
admin123456
```

Then immediately update:

- Admin password.
- Exchange rates.
- Shipping fees.
- Alipay QR image.
- WeChat QR image.
- WhatsApp QR image.

## Production Notes

- SQLite is suitable for MVP testing only.
- Use PostgreSQL for production.
- Local image uploads are suitable for MVP testing only.
- Use S3, Cloudflare R2, Supabase Storage, or similar object storage for production.
- Manual QR payment requires admin review of uploaded payment screenshots.
- Use HTTPS and set `COOKIE_SECURE=true` in production.

