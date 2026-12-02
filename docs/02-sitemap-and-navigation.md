# Sitemap & Role-Based Navigation

## 1. Route Groups

All frontend routes are partitioned into five explicit route groups with dedicated layouts and future RBAC guards:

| Route Group       | Base Prefix   | Allowed Roles                           | Layout Shell                                                 |
| :---------------- | :------------ | :-------------------------------------- | :----------------------------------------------------------- |
| Public Storefront | `/`           | `GUEST`, all authenticated roles        | `PublicLayout` (Top nav, search bar, category strip, footer) |
| Customer Portal   | `/customer/*` | `CUSTOMER` (and elevated staff testing) | `CustomerLayout` (Account sidebar + storefront header)       |
| Seller Center     | `/seller/*`   | `SELLER`                                | `SellerLayout` (Shop switcher, sidebar nav, KPI header)      |
| Delivery Portal   | `/delivery/*` | `DELIVERY_STAFF`                        | `DeliveryLayout` (Mobile-first task bar, route queue)        |
| Admin Console     | `/admin/*`    | `ADMIN`, `SUPER_ADMIN`, `SUPPORT_AGENT` | `AdminLayout` (Compact governance sidebar + audit header)    |

## 2. Sitemap Overview

```text
/                                   Storefront home & system foundation status
├── /products                       Catalog listing & faceted search (M06)
├── /products/:slug                 Product detail & variant selector (M06)
├── /shops/:slug                    Public vendor storefront (M04/M06)
├── /cart                           Shopping cart (M07)
├── /auth/login                     Sign in (M02)
├── /auth/register                  Customer & Seller registration (M02)
├── /docs                           Developer API & Architecture reference (M01)
│
├── /customer
│   ├── /customer                   Customer overview & quick links
│   ├── /customer/orders            Order history & tracking (M08/M11)
│   ├── /customer/wishlist          Saved wishlist items (M07)
│   ├── /customer/addresses         Delivery addresses & profile (M12)
│   └── /customer/support           Support tickets & returns (M15/M16)
│
├── /seller
│   ├── /seller                     Seller workspace overview & onboarding status
│   ├── /seller/shop                Shop profile & branding (M04)
│   ├── /seller/products            Product catalog & variants (M05)
│   ├── /seller/inventory           Stock levels & movements (M10)
│   └── /seller/orders              Seller order fulfillment (M08/M11)
│
├── /delivery
│   ├── /delivery                   Delivery staff active assignments (M11)
│   ├── /delivery/history           Completed deliveries & proof of delivery (M11)
│   └── /delivery/profile           Courier availability & settings (M11)
│
└── /admin
    ├── /admin                      Platform overview & health metrics
    ├── /admin/sellers              Seller approvals & moderation (M03/M04)
    ├── /admin/catalog              Categories, brands & product moderation (M03/M05)
    ├── /admin/orders               Marketplace order & dispute monitor (M08/M15)
    ├── /admin/users                User, role & permission management (M02/M03)
    └── /admin/audit-logs           Audit logs & platform settings (M03/M17)
```

## 3. Navigation & Accessibility Standards

- Every layout includes a keyboard-accessible "Skip to main content" link.
- Mobile viewports (`< 768px`) collapse sidebars into an accessible slide-over navigation drawer with `aria-expanded` and `Escape` key dismissal.
- Active navigation links expose `aria-current="page"`.
- Unmatched routes render a clean `404 Not Found` view with navigation back to `/` and the user's portal.
