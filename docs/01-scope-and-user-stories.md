# Scope, Roles, Business Rules & User Stories

## 1. Project Vision

Build a production-oriented **Multi-Vendor E-Commerce System** where multiple approved sellers manage shops, catalogs, inventory, and fulfillment, while customers discover products, place multi-vendor orders, pay securely in **ETB (Ethiopian Birr)**, track deliveries, and request support or returns. Platform administrators govern seller onboarding, catalog moderation, disputes, platform settings, and auditability.

## 2. User Roles

| Role                | Code             | Primary Responsibilities                                                                           |
| :------------------ | :--------------- | :------------------------------------------------------------------------------------------------- |
| Guest               | `GUEST`          | Browse public products, categories, and shops; register or sign in to order                        |
| Customer            | `CUSTOMER`       | Manage profile & addresses, cart, wishlist, checkout, orders, reviews, support, returns            |
| Seller              | `SELLER`         | Apply for onboarding, manage shop profile, products, variants, stock, seller orders, reports       |
| Delivery Staff      | `DELIVERY_STAFF` | View assigned deliveries, update delivery milestones, capture proof of delivery                    |
| Support Agent       | `SUPPORT_AGENT`  | Handle support tickets, disputes, and return requests within assigned permissions                  |
| Administrator       | `ADMIN`          | Moderate sellers and products, manage categories/brands, monitor orders, view reports & audit logs |
| Super Administrator | `SUPER_ADMIN`    | Manage admin accounts, RBAC policies, security settings, and high-risk platform operations         |

## 3. Core Business Rules

1. **Tenant / Seller Isolation**: A seller can only read or modify their own shop, products, inventory, and seller order groups (`SellerOrder`).
2. **Server-Side Integrity**: Customers cannot tamper with unit prices, discounts, totals, payment status, seller approval status, or order state via client payloads. All calculations run on the server.
3. **Decimal-Safe Money Arithmetic**: Every monetary column uses MySQL `DECIMAL` (e.g. `DECIMAL(12, 2)`), and backend calculations avoid IEEE-754 floating-point drift.
4. **Purchase-Time Order Snapshots**: `OrderItem` captures `productName`, `sku`, `unitPrice`, `sellerId`, `quantity`, and `discountAmount` at purchase time so historical orders remain immutable when catalog prices change.
5. **Inventory Consistency**: Stock is reserved/deducted transactionally to prevent overselling; expired or failed checkouts release reservations and record `StockMovement` entries.
6. **Multi-Vendor Order Splitting**: One customer `Order` can span multiple shops and is split into per-seller `SellerOrder` fulfillment groups.
7. **Idempotent & Verified Payments**: Payment initialization, callbacks, and refunds require idempotency keys and provider signature verification. Raw card numbers, CVVs, or payment passwords are never stored.
8. **Traceability & Auditability**: Order transitions, refunds, stock adjustments, and privileged admin actions emit immutable history/audit records.

## 4. MVP Boundary & Localization

- **Initial MVP**: Single country, primary currency `ETB`, customer accounts, seller onboarding & approval, product catalog, cart, checkout, order management, cash-on-delivery + one payment provider sandbox, and core admin reports.
- **Deferred Beyond MVP**: Multi-country tax engines, automated warehouse robotics, live courier GPS tracking, complex ML recommendations, and automated bank payouts.
- **Localization Readiness**: Currency formatting for `ETB`, configurable tax/shipping rules via `PlatformSetting`, and i18n-ready structure for English, Amharic (`am`), and Afaan Oromo (`om`).

## 5. Core User Stories by Module Group

- **Foundation (M01)**: As a developer, I can clone the repo, run migrations and seeds, verify `/api/v1/health`, and navigate all route shells across viewports.
- **Auth & RBAC (M02)**: As a user, I can register, verify my account, sign in securely, and access only routes permitted for my role.
- **Admin & Seller Onboarding (M03–M04)**: As a seller, I can apply with KYC details and manage my shop once approved by an admin.
- **Catalog, Storefront & Cart (M05–M07)**: As a customer, I can filter/search products, inspect variants, and manage my cart and wishlist.
- **Checkout, Payments & Inventory (M08–M10)**: As a customer, I can check out with atomic stock reservation and verified payment confirmation.
- **Delivery, Profile, Reviews, Promotions, Returns & Support (M11–M16)**: As a customer/seller/delivery staff, I can complete fulfillment, leave verified reviews, apply coupons, handle returns, and track notifications.
- **Analytics, Audit & Ops (M17–M18)**: As an admin, I can inspect platform metrics, immutable audit trails, backups, and security checks.
