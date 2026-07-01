# Render Deployment Guide

This project must be deployed as a Render Web Service because it uses server-side Next.js features, Prisma, SQLite, login sessions, file uploads, and admin actions.

Do not deploy it as a Static Site.

## Recommended Render Settings

Use these values when creating a free temporary test service manually:

```text
Service Type: Web Service
Runtime: Node
Region: Singapore
Branch: main
Build Command: npm install && npm run prisma:generate && npm run build
Start Command: npm run render:start
```

Environment variables for free temporary testing:

```text
NODE_VERSION=22
DATABASE_URL=file:/tmp/liori-storage/liori.db
APP_STORAGE_DIR=/tmp/liori-storage
AUTH_SECRET=replace-with-a-long-random-secret
COOKIE_SECURE=true
```

Environment variables for stable paid testing with Persistent Disk:

```text
NODE_VERSION=22
DATABASE_URL=file:/opt/render/project/src/storage/liori.db
APP_STORAGE_DIR=/opt/render/project/src/storage
AUTH_SECRET=replace-with-a-long-random-secret
COOKIE_SECURE=true
```

Persistent disk for stable paid testing:

```text
Name: liori-data
Mount Path: /opt/render/project/src/storage
Size: 1 GB
```

## Why A Persistent Disk Is Needed

Render's normal service filesystem is temporary. Without a Persistent Disk, SQLite data and uploaded images can be lost after restart or redeploy.

For stable paid testing, this project stores persistent MVP data under:

```text
/opt/render/project/src/storage
```

That directory contains:

- SQLite database
- Product upload images
- Payment screenshots
- Alipay QR image
- WeChat QR image
- WhatsApp QR image

## Option A: Deploy With render.yaml

The repository already includes:

```text
render.yaml
```

Steps:

1. Push this repository to GitHub.
2. Open Render Dashboard.
3. Click `New +`.
4. Choose `Blueprint`.
5. Connect the GitHub repository.
6. Render reads `render.yaml`.
7. Fill `AUTH_SECRET` when Render asks for it.
8. Create the service.

The included `render.yaml` is configured for free temporary testing. It does not attach a Persistent Disk.

## Option B: Deploy Manually

Steps:

1. Open Render Dashboard.
2. Click `New +`.
3. Choose `Web Service`.
4. Connect the GitHub repository.
5. Choose the `main` branch.
6. Set Runtime to `Node`.
7. Set Build Command:

```bash
npm install && npm run prisma:generate && npm run build
```

8. Set Start Command:

```bash
npm run render:start
```

9. Open `Advanced`.
10. For free temporary testing, skip Persistent Disk.

For stable paid testing, add a Persistent Disk:

```text
Name: liori-data
Mount Path: /opt/render/project/src/storage
Size: 1 GB
```

11. Add Environment Variables:

```text
NODE_VERSION=22
DATABASE_URL=file:/opt/render/project/src/storage/liori.db
APP_STORAGE_DIR=/opt/render/project/src/storage
AUTH_SECRET=replace-with-a-long-random-secret
COOKIE_SECURE=true
```

For free temporary testing, use these instead:

```text
DATABASE_URL=file:/tmp/liori-storage/liori.db
APP_STORAGE_DIR=/tmp/liori-storage
AUTH_SECRET=replace-with-a-long-random-secret
COOKIE_SECURE=true
```

12. Click `Create Web Service`.
13. Wait for the first deploy to finish.
14. Open the Render URL.
15. Login to `/admin` with the default admin account.
16. Change the admin password from `Settings`.
17. Upload QR codes from `Settings`.
18. Add products from `Products`.

## Default Admin

```text
email: admin@lioristudio.com
password: admin123456
```

## Important Testing Notes

- The first startup runs database initialization automatically.
- The seed script creates the default admin only if missing.
- The seed script creates default currency settings only if missing.
- Changing the admin password will not be reset by later restarts.
- Changing exchange rates will not be reset by later restarts.
- Product data and uploaded files are preserved only when the Persistent Disk is attached.

## If You Use Render Free Tier

Free Web Services cannot use Persistent Disk storage. The site may run, but SQLite data and uploaded files can disappear after restart or redeploy.

Use the free tier only for a quick visual test. Use a paid instance with Persistent Disk for real client testing.
