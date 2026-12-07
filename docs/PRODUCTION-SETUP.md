# Production deployment checklist

## Deployments and shared data

- Deploy the storefront and admin applications as separate Vercel projects.
- Configure both projects with the exact same production `MONGODB_URI`. The storefront writes orders; the admin dashboard reads them. Do not use separate databases or local MongoDB fallbacks in production.
- Configure the backend project's `ALLOWED_ORIGINS` with the exact storefront and admin origins, comma-separated and without trailing slashes.
- Keep all credentials server-side. Never prefix admin passwords, session secrets, database URIs, Telegram tokens, or email API keys with `NEXT_PUBLIC_`.

## Admin application environment

Set these variables in the admin Vercel project:

- `MONGODB_URI`: production MongoDB connection string.
- `ADMIN_USERNAME`: unique admin login name.
- `ADMIN_PASSWORD`: long, unique password.
- `ADMIN_SESSION_SECRET`: at least 32 random characters; use a different value for each environment.
- `ALLOWED_ORIGINS`: `https://www.newopticcorner.com.np,https://admin.newopticcorner.com.np`.
- Existing Cloudinary credentials used for product image uploads.

The new login endpoint fails closed with HTTP 503 until the three admin authentication variables are configured. Existing client-side default credentials are no longer used.

## Storefront notification environment

Set these in the storefront Vercel project:

- `MONGODB_URI`: the same production database used by the admin project.
- `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID`: optional free admin order alerts. Create the bot using Telegram's BotFather, open the bot from the receiving admin account and press Start, then obtain the private chat ID. Never commit the token.
- `RESEND_API_KEY` and `ORDER_EMAIL_FROM`: optional customer order confirmation email. Verify the sender domain in Resend before enabling this. The checkout collects the customer's email address.

Notification delivery is best-effort and occurs only after the order is persisted. A Telegram or email provider outage must not turn a saved order into a failed checkout.

## Before production rollout

1. Configure and verify the environment variables in both projects.
2. Confirm the MongoDB database and collection are shared.
3. Run lint, type-check and production builds for both repositories.
4. Test login, invalid login, session expiry, logout and direct unauthenticated API calls.
5. Place a test order for each prescription method and verify it appears in the admin dashboard.
6. Verify Telegram and customer email delivery using test accounts.
7. Verify product creation, image upload and deletion only while authenticated.
8. Review the live site and rollback plan before promoting the changes.

Do not merge or deploy until the build and end-to-end checks pass.
