# Grocery Commerce

End-to-end grocery ecommerce MVP for India with customer storefront, admin operations, own-staff delivery assignment, Razorpay online payments, COD, and PostgreSQL-backed persistence.

## Stack

- Next.js App Router for frontend and API routes
- Prisma ORM with PostgreSQL
- Custom JWT cookie auth
- Razorpay Standard Checkout
- Google Identity Services sign-in when configured
- Dev-mode phone OTP with an SMS-provider integration point

## Local Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy environment file:

   ```bash
   cp .env.example .env
   ```

3. Start PostgreSQL with Docker:

   ```bash
   docker compose up -d
   ```

   If Docker is not installed, use any local or managed PostgreSQL database and set
   `DATABASE_URL` in `.env` to that connection string.

4. Create schema and seed data:

   ```bash
   npm run prisma:migrate -- --name init
   npm run db:seed
   ```

5. Start the app:

   ```bash
   npm run dev
   ```

Default admin after seeding:

- Email: `admin@grocery.local`
- Password: `Admin@12345`

## Deployment

The cheapest maintainable production shape is a single Next.js service plus one managed PostgreSQL database.

Recommended low-cost setup:

- App: Render, Railway, Fly.io, or a small VPS.
- Database: Neon, Supabase Postgres, Railway Postgres, or provider-managed PostgreSQL.
- Build command: `npm run build`
- Start command: `npm run start`
- Required environment variables: all keys in `.env.example`, with production secrets.

Run the Prisma migration against production before first launch:

```bash
npm run db:deploy
```

See `DEPLOYMENT.md` for deployment steps and hosting configuration.

## Payment Notes

Use Razorpay test keys while developing. Switch `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `NEXT_PUBLIC_RAZORPAY_KEY_ID` to live keys only after completing Razorpay's go-live checklist.
