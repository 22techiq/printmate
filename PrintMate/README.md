# PrintMate by McOwino — deployment package

A Vercel + Neon commercial printing platform starter with customer accounts, pricing, document upload, order placement, IntaSend checkout initiation, order tracking and staff/admin order management.

## Important deployment status

This is a deployable application source package, but it is **not live-ready until you configure your own service credentials, apply the database schema, create an administrator account, and complete payment-provider webhook verification**. Never advertise payment as confirmed based on the browser return URL. The webhook endpoint intentionally fails closed unless a signature is supplied; confirm the exact current IntaSend webhook signature scheme and adapt `api/payments/webhook.js` to the official event format before accepting live payments.

## 1. Deploy to Vercel

1. Extract this ZIP.
2. Import the extracted project folder into Vercel (or push it to GitHub and import).
3. Set Node.js runtime to 20 or newer.
4. Add the environment variables listed in `.env.example`.
5. Deploy.

## 2. Create Neon database

1. Create a Neon PostgreSQL project.
2. Copy its pooled or direct connection string into `DATABASE_URL`.
3. Open Neon SQL Editor and run `database/schema.sql`.

## 3. Configure environment variables

Required:
- `DATABASE_URL`
- `JWT_SECRET` — generate a unique random value of at least 32 characters.
- `APP_URL` — exact deployed HTTPS URL.

Payments:
- `INTASEND_API_KEY`
- `INTASEND_PUBLISHABLE_KEY`
- `INTASEND_WEBHOOK_SECRET`

Storage:
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`
- `CLOUDINARY_FOLDER`

Email:
- `RESEND_API_KEY`
- `MAIL_FROM`

After adding or changing variables, redeploy.

## 4. Create the first administrator

For safety, public registration can only create customer accounts. After registering your own account, run this SQL in Neon SQL Editor, replacing the email:

```sql
UPDATE users SET role='admin' WHERE email='your-admin-email@example.com';
```

Sign out and sign back in. The admin console is `/admin.html`.

## 5. Configure Cloudinary

Create a Cloudinary account. Set the cloud name, API key and API secret in Vercel. The app creates a short-lived signed upload request from the server. Configure an upload restriction/retention policy in Cloudinary and keep customer documents private where your chosen Cloudinary delivery model supports authenticated access. The current customer document URL is stored on the order; review privacy settings and implement authenticated download proxying before production use with sensitive documents.

## 6. Configure IntaSend

Use sandbox credentials first. Confirm the current checkout API request/response fields and webhook event schema in the IntaSend merchant documentation for your account. Register the webhook endpoint:

`https://YOUR-APP.vercel.app/api/payments/webhook`

The included webhook uses a generic HMAC-SHA256 header placeholder and is deliberately fail-closed. It must be matched to the actual IntaSend signature mechanism and tested with genuine signed webhook events before enabling live checkout. Do not remove signature verification. Verify amount, currency, invoice reference, and final transaction status server-to-server before marking an order paid.

## 7. Pricing configuration

Edit `lib/pricing.js`. Current illustrative base rates are KES per page:
- A4 B&W: 5
- A3 B&W: 15
- A5 B&W: 4
- A4 colour: 20
- A3 colour: 50
- A5 colour: 15
- Delivery: KES 250 flat
- Double-sided: 15% discount on print component
- Finishing: stapling 20, spiral 100, lamination 80 per copy

These are sample values. Replace them with your actual shop prices and delivery zones before launch. The page count is entered by the customer; production should validate it against the uploaded document using a trusted server-side document-processing service.

## Included routes

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/me`
- `POST /api/pricing`
- `GET /api/upload/signature`
- `POST /api/orders/create`
- `GET /api/orders/mine`
- `POST /api/payments/checkout`
- `POST /api/payments/webhook`
- `GET /api/admin/summary` (admin)
- `GET /api/admin/orders` (admin/staff)
- `PATCH /api/admin/orders` (admin/staff)

## Production hardening still required

Before real customer launch:
1. Implement and test IntaSend's exact webhook signature verification and server-to-server transaction verification.
2. Add rate limiting for login, registration, upload-signature and checkout endpoints (e.g. managed edge rate limiting).
3. Add email verification, password reset and transactional email workflows.
4. Add private document delivery/proxying, malware scanning, retention/deletion policy and access audit logs.
5. Add idempotency and reconciliation for payment webhooks, duplicate callbacks and delayed payments.
6. Add server-side PDF page-count validation, file MIME inspection and strict upload allowlists.
7. Add delivery-zone pricing, shop address/hours, dispatch assignment and customer notifications.
8. Add privacy policy, terms, refund policy and Kenya Data Protection Act compliance review.
9. Add database backups, monitoring, alerts and staff audit trail.
10. Test M-Pesa and card flows in IntaSend sandbox, including failures, cancellation, timeout, duplicate callback and refund scenarios.

## Branding

Brand: PrintMate by McOwino  
Tagline: Print smart. Print simple.  
Palette: midnight navy `#101c2c`, teal `#10b9a5`, white and cool grey.
