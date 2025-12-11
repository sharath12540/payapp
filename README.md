This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

---

## Local database & Prisma

This project uses Prisma with a PostgreSQL database. Below are quick steps to get the database and Prisma working locally.

1) .env

Create or update the project root `.env` with a DATABASE_URL pointing to your local Postgres. Example used in this repo:

```properties
DATABASE_URL="postgresql://postgres:password@localhost:5432/zappay?schema=public"
```

2) Start Postgres (macOS / Homebrew)

If you installed Postgres with Homebrew, start it:

```bash
brew services start postgresql@14
# or if you prefer to run it in the foreground:
# /opt/homebrew/opt/postgresql@14/bin/postgres -D /opt/homebrew/var/postgresql@14
```

3) Create the database (if it doesn't exist)

You can use `psql`:

```bash
/opt/homebrew/opt/postgresql@14/bin/psql -d postgres -c "CREATE ROLE postgres WITH LOGIN PASSWORD 'password';"
/opt/homebrew/opt/postgresql@14/bin/psql -d postgres -c "ALTER ROLE postgres WITH SUPERUSER;"
/opt/homebrew/opt/postgresql@14/bin/psql -d postgres -c "CREATE DATABASE zappay OWNER postgres;"
```

4) Run Prisma migrate and generate the client

```bash
npx prisma migrate dev --name init
npx prisma generate
```

5) Test via provided script

There is a tiny test script that inserts and reads an `Order` record using the generated Prisma client:

```bash
npm run prisma-test
```

You can also remove the most recent test Order inserted by the script:

```bash
npm run prisma-test:cleanup
```

Notes
- The generated Prisma client is at `app/generated/prisma`.
- The test script uses CommonJS `require()` to import the client and is intentionally simple. If you prefer TypeScript/ESM, I can convert it.
- For production, don't use the `postgres` superuser or plaintext passwords in `.env`; use a dedicated DB user and secure secrets.

## Stripe / Card Payments

This project uses Stripe for processing card payments. Here's how to set it up locally:

1) Install the Stripe CLI

   ```bash
   # macOS with Homebrew
   brew install stripe/stripe-cli/stripe

   # Windows with Scoop
   scoop bucket add stripe https://github.com/stripe/scoop-stripe-cli.git
   scoop install stripe
   ```

   For other platforms, see [Stripe CLI installation docs](https://stripe.com/docs/stripe-cli#install).

2) Login to Stripe CLI

   ```bash
   stripe login
   ```

3) Set up environment variables

   Add these to your `.env`:
   ```properties
   STRIPE_SECRET_KEY=sk_test_...
   STRIPE_WEBHOOK_SECRET=whsec_...
   STRIPE_SUCCESS_URL=http://localhost:3000/dashboard?payment=success
   STRIPE_CANCEL_URL=http://localhost:3000/dashboard?payment=cancelled
   ```

4) Run the webhook listener

   ```bash
   # Start the webhook listener
   node scripts/stripe-webhook.js
   ```

   The script will forward Stripe webhook events to your local development server.

   Keep this running in a separate terminal while testing payments.

5) Test webhooks

   ```bash
   # Trigger test events
   stripe trigger payment_intent.succeeded
   ```

   The webhook endpoint will receive these test events as if they were real.

Notes:
- Always use test API keys for development
- The webhook listener must be running to receive payment events
- Use the Stripe dashboard to monitor test payments and webhooks
- For production, set up proper webhook signing and verification
This project supports wallet top-ups via Stripe Checkout. To enable card top-ups, add the following environment variables to your `.env` (or set them in your deployment environment):

```
STRIPE_SECRET_KEY=sk_test_...
STRIPE_SUCCESS_URL=https://your-app.example.com/dashboard?topup=success
STRIPE_CANCEL_URL=https://your-app.example.com/dashboard?topup=cancel

If you want to verify Stripe webhooks (recommended), also set:

```
STRIPE_WEBHOOK_SECRET=whsec_...
```
```

The server endpoint `/api/checkout/card/session` will create a Stripe Checkout session and return a URL; the dashboard UI redirects the user to Stripe Checkout to enter card details.
