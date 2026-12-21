# პირველი (Pirveli)

A marketplace for handmade goods by Georgian makers: ceramics, enamel jewelry, felt, textiles, wood and leather. Georgian-only interface, prices in GEL.

![Pirveli home page](docs/screenshot.png)

## Features

- Catalog: category pages, search with filters and sorting, product pages with photo gallery
- Wishlist (saved in the browser)
- Accounts: sign up, sign in, email verification, password reset (JWT in httpOnly cookies)
- Multi-vendor model: shops approved by admins, 10% commission, mock payments
- Animated hero: rotating 3D dot sculptures of seven crafts

## Stack

Next.js 16 (App Router) · MongoDB Atlas with Mongoose · Tailwind CSS 4 + shadcn/ui · Resend (email) · deployed on Vercel

## Run locally

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local` and fill in `MONGODB_URI`, `JWT_SECRET` and `JWT_REFRESH_SECRET`.
3. Create the categories and settings in the database:

   ```bash
   npm run seed
   ```

4. Start the dev server and open http://localhost:3000:

   ```bash
   npm run dev
   ```

`GET /api/health` reports whether the app can reach MongoDB.

## Deploy on Vercel

Set the same variables in Vercel (Settings → Environment Variables), with `APP_URL` set to the deployed address and `RESEND_API_KEY` / `EMAIL_FROM` for emails. In MongoDB Atlas → Network Access, allow `0.0.0.0/0` so Vercel can connect.
