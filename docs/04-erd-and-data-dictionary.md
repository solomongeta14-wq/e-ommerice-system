# Entity Relationship Diagram (ERD) & Data Dictionary

## 1. Entity Relationship Diagram

```mermaid
erDiagram
    User ||--o{ UserRole : has
    Role ||--o{ UserRole : assigned_to
    Role ||--o{ RolePermission : grants
    Permission ||--o{ RolePermission : included_in

    User ||--o| CustomerProfile : has
    User ||--o| SellerProfile : has
    User ||--o{ Address : owns
    User ||--o{ Notification : receives
    User ||--o{ AuditLog : performs

    SellerProfile ||--o{ Shop : owns
    Shop ||--o{ Product : lists
    Category ||--o{ Category : parent_of
    Category ||--o{ Product : categorizes
    Brand ||--o{ Product : brands

    Product ||--o{ ProductVariant : has
    Product ||--o{ ProductImage : has
    Product ||--o{ Review : receives

    ProductVariant ||--o| Inventory : tracks
    Inventory ||--o{ StockMovement : logs

    CustomerProfile ||--o| Cart : owns
    Cart ||--o{ CartItem : contains
    ProductVariant ||--o{ CartItem : referenced_in

    CustomerProfile ||--o| Wishlist : owns
    Wishlist ||--o{ WishlistItem : contains
    Product ||--o{ WishlistItem : saved_in

    CustomerProfile ||--o{ Order : places
    Order ||--o{ SellerOrder : splits_into
    Shop ||--o{ SellerOrder : fulfills
    SellerOrder ||--o{ OrderItem : contains
    Order ||--o{ OrderStatusHistory : tracks
    SellerOrder ||--o{ Shipment : ships_via
    Shipment ||--o{ DeliveryAssignment : assigned_to

    Order ||--o{ Payment : paid_by
    Payment ||--o{ PaymentAttempt : attempts
    Payment ||--o{ Refund : refunds

    Coupon ||--o{ Order : discounts
    Shop ||--o{ Promotion : runs
    Order ||--o{ ReturnRequest : requests
    User ||--o{ SupportTicket : opens
```

## 2. Data Dictionary (Core Entities)

| Domain                  | Entities                                                                                       | Key Purpose                                                                                                                |
| :---------------------- | :--------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------- |
| **Foundation & Config** | `PlatformSetting`, `AuditLog`, `Notification`                                                  | Key-value marketplace settings (ETB currency, tax/shipping defaults), immutable security audit records, user notifications |
| **Identity & RBAC**     | `User`, `Role`, `Permission`, `UserRole`, `RolePermission`                                     | Accounts, multi-role assignment, fine-grained permissions                                                                  |
| **Profiles & Shops**    | `CustomerProfile`, `SellerProfile`, `Shop`, `Address`                                          | Customer metadata, seller KYC/approval state, vendor storefront, delivery addresses                                        |
| **Catalog & Stock**     | `Category`, `Brand`, `Product`, `ProductVariant`, `ProductImage`, `Inventory`, `StockMovement` | Hierarchical categories, products with SKU variants, image metadata (no binaries in DB), stock counts & audit ledger       |
| **Shopping**            | `Cart`, `CartItem`, `Wishlist`, `WishlistItem`                                                 | Persistent customer cart and saved items                                                                                   |
| **Orders & Delivery**   | `Order`, `SellerOrder`, `OrderItem`, `OrderStatusHistory`, `Shipment`, `DeliveryAssignment`    | Multi-vendor order splitting, price snapshots (`DECIMAL(12,2)`), state audit trail, courier assignment & proof of delivery |
| **Payments & Refunds**  | `Payment`, `PaymentAttempt`, `Refund`                                                          | Idempotent provider transactions, callback verification logs, item-level refunds                                           |
| **Engagement & Care**   | `Coupon`, `Promotion`, `Review`, `ReturnRequest`, `SupportTicket`                              | Promotional discounts, verified buyer reviews, RMA returns, customer support tickets                                       |
