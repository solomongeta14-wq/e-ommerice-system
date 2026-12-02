# Interface Wireframes (Mobile-First & Desktop)

## 1. Public Storefront (`/`)

```text
+------------------------------------------------------------------------------+
| [Brand Logo]   [ Search products, brands, shops...          ]  [Cart] [Sign] |
+------------------------------------------------------------------------------+
| Categories: Electronics | Fashion | Home | Groceries | Beauty | Books        |
+------------------------------------------------------------------------------+
| HERO BANNER                                                                  |
| Multi-Vendor Marketplace Foundation   [Browse Catalog] [Become a Seller]     |
+------------------------------------------------------------------------------+
| SYSTEM & ARCHITECTURE STATUS BAR (Module 01)                                 |
| API: Connected (v1) | MySQL/Prisma: Healthy | Active Modules: 01 / 20        |
+------------------------------------------------------------------------------+
| PORTAL WORKSPACES (Quick Entry Cards)                                        |
| [ Customer Portal ]  [ Seller Center ]  [ Delivery Portal ]  [ Admin ]       |
+------------------------------------------------------------------------------+
| FOOTER: Marketplace Info | Localization (ETB / EN) | API Docs (/api/v1/docs) |
+------------------------------------------------------------------------------+
```

## 2. Customer Portal (`/customer`)

```text
+------------------------------------------------------------------------------+
| Header: Brand | Search | Cart Badge | Customer Menu                          |
+-------------------+----------------------------------------------------------+
| Sidebar (Desktop) | Main Content Area                                        |
| - Overview        | Page Title + Breadcrumb                                  |
| - My Orders       | +---------------+ +---------------+ +---------------+      |
| - Wishlist        | | Active Orders | | Saved Items   | | Open Tickets  |      |
| - Addresses       | +---------------+ +---------------+ +---------------+      |
| - Support         | Recent Orders Table (Responsive Card Stack on Mobile)    |
+-------------------+----------------------------------------------------------+
```

## 3. Seller Center (`/seller`)

```text
+------------------------------------------------------------------------------+
| Header: Shop Name Badge | Verification Status Pill | Quick Actions           |
+-------------------+----------------------------------------------------------+
| Sidebar           | Main Content Area                                        |
| - Dashboard       | KPI Summary Row (Orders Today, Low Stock, Revenue ETB)   |
| - Shop Profile    | Action Queue (Pending SellerOrders / Low Stock Alerts)   |
| - Products        | Filterable Data Table with Pagination & Modal Editor     |
| - Inventory       |                                                          |
| - Seller Orders   |                                                          |
+-------------------+----------------------------------------------------------+
```

## 4. Delivery Portal (`/delivery`) — Mobile-First

```text
+----------------------------------+
| Delivery Portal   [Online/Shift] |
+----------------------------------+
| Assigned Today (Count)           |
| +------------------------------+ |
| | Order #ORD-1042              | |
| | Pickup: Bole Shop -> Kazanchis| |
| | Status: IN_TRANSIT  [Update] | |
| +------------------------------+ |
| +------------------------------+ |
| | Order #ORD-1045              | |
| | Status: ASSIGNED    [Accept] | |
| +------------------------------+ |
+----------------------------------+
| Bottom Nav: Queue | History | Me |
+----------------------------------+
```

## 5. Admin Console (`/admin`)

```text
+------------------------------------------------------------------------------+
| Admin Governance Header: Environment Badge | Request Trace | Operator Profile|
+-------------------+----------------------------------------------------------+
| Sidebar           | Main Content Area                                        |
| - Overview        | Platform Health & Pending Moderation Counters            |
| - Sellers         | Moderation Queue Table (Approve / Reject / Suspend)      |
| - Catalog         | System Configuration & Audit Trail Preview               |
| - Orders          |                                                          |
| - Users & RBAC    |                                                          |
| - Audit Logs      |                                                          |
+-------------------+----------------------------------------------------------+
```
