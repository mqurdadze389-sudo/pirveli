# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: people in Georgia buying a unique handmade gift, browsing and checking out in Georgian with prices in GEL. Guests can check out without an account.

Secondary roles (from `docs/MVP_SPEC.md`): sellers (approved designers and makers who run one shop each and ship their own orders) and admins (approve shops, hide listings, track manual payouts).

## Product Purpose

A multi-vendor marketplace for handmade goods made in Georgia. Approved makers open shops and list products; buyers browse, search and buy from several shops in one checkout. Success for the MVP: buyers find and pay for a gift easily, and sellers receive and fulfil their sub-orders.

## Positioning

Open decision: not yet confirmed by the user. Candidates from the spec: admin-approved shops, and one cart and payment across many shops.

## Operating Context

- Buyers: browse, search, cart, single payment split into per-shop sub-orders, guest checkout allowed.
- Sellers: shop dashboard after admin approval; flat shipping fees (Tbilisi / regions); enter tracking numbers.
- Admins: shop approval, listing moderation, order cancellation and refunds, manual bank-transfer payouts, a global commission percentage.

## Capabilities and Constraints

- UI language is Georgian only; strings live in a dictionary (`src/i18n/`) so other languages can be added later.
- Currency GEL only.
- Order statuses: Paid, Shipped, Delivered, plus Cancelled and Refunded by admin.
- Out of scope for the MVP: wishlists, reviews, buyer–seller messaging, following shops, social or SMS login, courier integration, multi-currency, coupons, digital products.
- Stack in place: Next.js App Router, Tailwind, shadcn/ui, MongoDB, Cloudinary images.

## Brand Commitments

Open decision: the name "Pirveli" is a placeholder (`src/config/site.ts`); no logo, palette or voice is confirmed.

## Evidence on Hand

Seed data only (sample sellers, categories and products). No real testimonials, press or sales figures exist; do not invent them.
