# Deployment Guide

This MVP is optimized for low operational cost: one Next.js service plus one managed PostgreSQL database.

## Recommended Targets

Use one of these:

- Render web service + Render PostgreSQL
- Railway app + Railway PostgreSQL
- Fly.io app + managed PostgreSQL
- Small VPS + PostgreSQL

Avoid serverless file storage for this version because uploaded product media is represented as URLs and the database is PostgreSQL.

## Production Environment Variables

Set these in the hosting provider:

```bash
DATABASE_URL="postgresql://..."
JWT_SECRET="generate-a-strong-random-secret"
APP_URL="https://your-domain.example"

RAZORPAY_KEY_ID="rzp_live_..."
RAZORPAY_KEY_SECRET="..."
NEXT_PUBLIC_RAZORPAY_KEY_ID="rzp_live_..."

GOOGLE_CLIENT_ID="..."
NEXT_PUBLIC_GOOGLE_CLIENT_ID="..."

OTP_DEV_MODE="false"
```

For real phone OTP, connect `/api/auth/otp/request` to an SMS provider such as MSG91, Twilio, or AWS SNS before setting `OTP_DEV_MODE=false`.

## First Deploy

Run these once against the production database:

```bash
npm ci
npm run db:deploy
npm run db:seed
npm run build
npm run start
```

Default seeded admin:

- Email: `admin@grocery.local`
- Password: `Admin@12345`

Change this password immediately after first login.

## Render Blueprint Notes

`render.yaml` provisions a web service and PostgreSQL database. After Render creates the database, add Razorpay, Google, and JWT variables in the service environment. Run the seed command once from a Render shell:

```bash
npm run db:seed
```

## Razorpay Go-Live

Use Razorpay test keys locally. For production, complete account activation, switch to live keys, and test both success and failure callbacks before accepting customer payments.
