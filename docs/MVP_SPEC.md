# Handcrafted Marketplace — MVP Spec

Status: **Draft for review** · 2026-12-14

A multi-vendor marketplace for handmade goods in Georgia. Approved designers and makers open shops and list products. Buyers browse, search, and buy from several shops in one checkout.

---

## 1. Decisions (from Q&A)

| Area | Decision |
|---|---|
| Model | Multi-vendor marketplace (Etsy-style) |
| Market | Georgia, prices in **GEL** |
| UI language | **Georgian only** (strings kept in a dictionary so English can be added later) |
| Payments | Local Georgian gateway behind a **provider interface**; ships with a **mock provider**. Real gateway (BOG / TBC / Flitt) plugged in later |
| Payouts | Manual bank transfers by admin, tracked in admin panel |
| Revenue | Fixed **% commission** per sale (global setting) |
| Sellers | Anyone can apply → **admin approves** shop |
| Listings | Publish instantly; admin can hide |
| Auth | Custom **JWT in httpOnly cookies** (email + password). Google sign-in later |
| Guest checkout | **Allowed** |
| Shipping | Seller sets **flat fees** (Tbilisi / regions); seller ships and enters tracking |
| Multi-shop cart | **One payment**, split into **sub-orders per shop** |
| Order statuses | Paid → Shipped → Delivered (+ Cancelled / Refunded by admin) |
| Images | **Cloudinary** |
| Email | **Resend** |
| UI | **Tailwind + shadcn/ui**, clean & minimal style |
| API style | Server Components for reads, **Server Actions** for mutations, **Route Handlers** for payment callbacks/webhooks |
| Language | **TypeScript** |
| DB | **MongoDB Atlas**. Data layer: **Mongoose** proposed (⚠ not yet confirmed) |
| Deploy | GitHub → **Vercel** |
| Seed data | Yes: admin, sample sellers, categories, products |

### Out of scope for MVP
Favorites/wishlist, reviews, buyer↔seller messaging, following shops, Google/Facebook/SMS login, courier API integration, multi-currency, English/Russian UI, automated seller payouts, coupons/discounts, digital products.

---

## 2. Roles

| Role | Can |
|---|---|
| Guest | Browse, search, add to cart, check out as guest |
| Buyer (registered) | All of the above + order history, saved addresses, apply to become a seller |
| Seller | Buyer abilities + shop dashboard (only after admin approval) |
| Admin | Everything + admin panel |

A user has one `role` (`buyer` / `seller` / `admin`), and a seller owns exactly one shop.

---

## 3. Tech architecture

- **Next.js (App Router)** on Vercel, TypeScript, `src/` layout
- **MongoDB Atlas** with a cached connection in `lib/db.ts` (serverless-safe)
- **Auth:** `jose` for JWT signing (edge-compatible, works in `middleware.ts`) and `bcryptjs` for password hashing
  - Access token: 15 minutes, cookie `at`, httpOnly, Secure, SameSite=Lax
  - Refresh token: 30 days, cookie `rt`, stored hashed in the DB (so it can be revoked)
  - `middleware.ts` guards `/account/*`, `/seller/*`, and `/admin/*` by role
  - Email verification and password reset use one-time tokens sent through Resend
- **Validation:** Zod schemas shared by forms (react-hook-form) and Server Actions
- **Images:** the browser sends each photo to `/api/upload`, which checks it (real photo, max 2 MB, rate limit) and stores it in Cloudinary as WebP. The DB stores `publicId` + URL
- **Payments:** `PaymentProvider` interface:
  ```ts
  interface PaymentProvider {
    createPayment(order): Promise<{ redirectUrl: string; providerRef: string }>;
    handleCallback(req: Request): Promise<{ orderId: string; status: 'paid' | 'failed' }>;
    refund(payment, amount): Promise<void>;
  }
  ```
  `MockProvider` shows a fake "Pay / Fail" page. The callback is a Route Handler at `/api/payments/[provider]/callback`
- **Money:** stored as integers in **tetri** (1 GEL = 100 tetri) and formatted as `₾12.50`
- **Search:** MongoDB text index on product title, description, and tags with language `none` (Georgian has no stemmer). Atlas Search can be added later
- **Font:** a font with Georgian glyphs (e.g. *Noto Sans Georgian* or *FiraGO*) via `next/font`
- **Env vars:** `MONGODB_URI`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `CLOUDINARY_*`, `RESEND_API_KEY`, `EMAIL_FROM`, `APP_URL`, `PAYMENT_PROVIDER=mock`

---

## 4. Data models

```
User
  _id, email (unique), passwordHash, name, phone?
  role: 'buyer' | 'seller' | 'admin'
  emailVerified: bool, status: 'active' | 'banned'
  addresses: [{ fullName, phone, city, region, line1, isDefault }]
  refreshTokens: [{ hash, expiresAt }]
  createdAt

Shop
  _id, owner → User (unique), name, slug (unique), bio, logo{url,publicId}, banner{...}
  status: 'pending' | 'approved' | 'rejected' | 'suspended'
  rejectionReason?
  shipping: { tbilisi: tetri, regions: tetri, processingDays: number }
  payout: { bankName, iban, accountHolder }   // for manual payouts
  createdAt, approvedAt?

Category
  _id, name (ka), slug, parent → Category?, order, isActive

Product
  _id, shop → Shop, category → Category
  title, slug, description, tags[]
  images: [{ url, publicId }]            // 1–10
  price: tetri                            // base price when no variants
  stock: number | null                    // null = made to order
  options: [{ name: 'ზომა', values: ['S','M'] }]       // up to 2 option types
  variants: [{ _id, optionValues: {ზომა:'S'}, price, stock, sku? }]
  personalization: { enabled, label, maxLength, required }
  status: 'active' | 'draft' | 'hidden_by_admin'
  salesCount, createdAt
  // indexes: text(title, description, tags), {category, status, price}, {shop, status}

Cart
  _id, user → User? , guestId? (cookie)
  items: [{ product, variantId?, qty, personalization? }]
  updatedAt (TTL 30 days for guest carts)

Order                       // what the buyer pays for
  _id, number (human-readable, e.g. HC-10023)
  user → User? , guestEmail?, guestAccessToken? (for guest order lookup link)
  contact: { name, email, phone }
  shippingAddress: { city, region, line1 }
  itemsTotal, shippingTotal, grandTotal   // tetri
  paymentStatus: 'pending' | 'paid' | 'failed' | 'refunded'
  payment: { provider, providerRef, paidAt? }
  commissionRate (snapshot)
  createdAt

SubOrder                    // one per shop inside an Order
  _id, order → Order, shop → Shop
  items: [{ product, variantId?, titleSnapshot, imageSnapshot, optionSnapshot,
            unitPrice, qty, personalization? }]
  itemsTotal, shippingFee, commission, sellerEarnings
  status: 'awaiting_payment' | 'paid' | 'shipped' | 'delivered' | 'cancelled' | 'refunded'
  tracking?: { carrier, code }
  statusHistory: [{ status, at, by }]
  payout → Payout?

Payout
  _id, shop → Shop, subOrders[], amount, status: 'pending' | 'paid'
  reference (bank transfer ref), paidAt, createdBy → User

Settings (singleton)
  commissionRate (e.g. 0.10), supportEmail
```

---

## 5. Key flows

### Seller onboarding
1. A registered buyer goes to "Open a shop" and fills in the shop name, slug, bio, logo, shipping fees, and bank/IBAN details.
2. The shop is created with status `pending`, and the admin gets an email.
3. The admin approves it: the user's role becomes `seller`, the shop becomes `approved`, and the seller gets an email. If the admin rejects it, the reason is emailed.

### Checkout (registered or guest)
1. The cart shows items grouped by shop, with each shop's shipping fee (Tbilisi vs regions, based on the selected city).
2. The buyer enters contact details and an address (guests also enter an email).
3. A Server Action re-validates prices and stock, then creates an `Order` (pending) and one `SubOrder` per shop with price/commission snapshots.
4. `provider.createPayment()` returns a URL, and the buyer is redirected to it.
5. The callback goes to `/api/payments/[provider]/callback`. It is idempotent: in a **Mongo transaction** it checks stock, decrements it, and sets order `paid` and sub-orders `paid`.
   - If stock ran out in the meantime, the payment is refunded and the order is marked failed.
6. Emails go out: a confirmation to the buyer (guests get a lookup link `/orders/lookup?token=…`) and a "new order" email to each seller.
7. Unpaid pending orders older than 1 hour are ignored (a cleanup can come later).

### Fulfilment
The seller marks a sub-order as **Shipped** (with optional tracking), then **Delivered**, and the buyer gets an email at each change. Only the admin can **Cancel/Refund**, which calls `provider.refund` (manual in the mock) and restocks.

### Payouts
In the admin panel, delivered sub-orders that are not yet paid out are grouped by shop. The admin creates a payout, transfers the money by bank manually, and marks it paid with a reference. The seller sees pending vs paid earnings.

---

## 6. Pages

**Public**
- `/` Home: hero, categories, newest products
- `/c/[slug]` Category page: filters (price range, subcategory) and sorting (newest, price ↑↓, popular)
- `/search?q=` Search results with the same filters
- `/p/[slug]` Product: gallery, variant picker, stock, personalization field, shop card
- `/shop/[slug]` Shop page with its products
- `/cart`, `/checkout`, `/checkout/result`
- `/orders/lookup` Guest order view (by token)
- `/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password`

**Buyer** `/account`
- Orders list and detail, addresses, profile/password, "Open a shop" application with its status

**Seller** `/seller`
- Dashboard (sales, pending earnings, recent orders)
- Products list and create/edit (images, options/variants, stock, personalization, draft/active)
- Orders list and detail (status updates, tracking)
- Shop settings (profile, shipping fees, bank details)
- Earnings & payouts

**Admin** `/admin`
- Shop applications (approve/reject)
- Shops and users (suspend/ban)
- Products (hide/unhide)
- Categories (CRUD, tree, ordering)
- Orders (all, cancel/refund)
- Payouts (create, mark paid)
- Settings (commission rate)

---

## 7. Emails (Resend)
Verify email · Password reset · Order confirmation (buyer) · New order (seller) · Order shipped / delivered (buyer) · Shop application received (admin) · Shop approved / rejected (seller) · Payout sent (seller)

---

## 8. Seed script (`npm run seed`)
- 1 admin, 3 approved sellers with shops, 1 pending application, 2 buyers
- Category tree in Georgian: სამკაულები (jewelry), კერამიკა (ceramics), ტექსტილი (textiles), ხე (wood), ტყავი (leather), ხელოვნება (art), სახლი და დეკორი (home & decor), …
- About 30 products with placeholder images, some with variants and personalization
- Commission set to 10%

---

## 9. Build phases

1. **Foundation:** Next.js + TS + Tailwind + shadcn, DB connection, models, Georgian dictionary, layout, git repo
2. **Auth:** register, login, refresh, logout, email verification, password reset, middleware role guards
3. **Catalog:** categories, product/shop pages, search, filters, sorting, seed script
4. **Seller:** shop application, admin approval, product CRUD with Cloudinary, shop settings
5. **Cart & checkout:** guest and user carts, merging on login, split orders, mock payment provider, callback transaction, emails
6. **Fulfilment & money:** seller order management, admin orders/refunds, earnings, payouts
7. **Admin polish & deploy:** moderation, settings, Vercel deploy with Atlas and env vars

---

## 10. Open questions
1. **DB layer:** Mongoose (proposed) or the native driver + Zod?
2. **Brand / project name** and domain (the folder is called `pirveli`; is that the name?)
3. **Commission %:** 10% is assumed
4. **Shipping regions:** is a Tbilisi vs. rest-of-Georgia split enough?
5. **Legal pages:** terms of service, privacy policy, and seller agreement. You'll need to provide the text (placeholders for now)
6. **Payment gateway contract:** which bank you sign with determines the real provider implementation
