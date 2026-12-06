# Test Plan, Backlog & Release Checklist

## 1. Testing Pyramid

| Layer                   | Tooling                                         | Scope                                                                                |
| :---------------------- | :---------------------------------------------- | :----------------------------------------------------------------------------------- |
| Unit Tests              | `Vitest`                                        | Shared Zod validators, money/ETB formatters, error classes, UI components            |
| Integration / API Tests | `Vitest` + `Supertest`                          | Express routes, validation middleware, request IDs, `/api/v1/health`, OpenAPI schema |
| End-to-End Tests        | `Playwright` (scaffolded in M01, expanded M02+) | Critical storefront, checkout, seller, and admin user journeys                       |

## 2. Module Backlog (20-Document Roadmap)

| #   | Module                                           | Status                        |
| :-- | :----------------------------------------------- | :---------------------------- |
| 00  | Master Project Blueprint & Sprint 0 Deliverables | Included in M01               |
| 01  | Project Foundation and Architecture              | Complete                      |
| 02  | Authentication and Authorization                 | Complete                      |
| 03  | Admin Dashboard and Platform Management          | Planned                       |
| 04  | Seller Onboarding and Shop Management            | Planned                       |
| 05  | Product Catalog and Category Management          | Planned                       |
| 06  | Customer Storefront, Search, and Product Details | Planned                       |
| 07  | Cart and Wishlist                                | Planned                       |
| 08  | Checkout and Order Management                    | Planned                       |
| 09  | Payment Integration and Reconciliation           | Planned                       |
| 10  | Inventory and Stock Management                   | Planned                       |
| 11  | Delivery and Shipment Management                 | Planned                       |
| 12  | Customer Account and Profile                     | Planned                       |
| 13  | Reviews, Ratings, and Questions                  | Planned                       |
| 14  | Promotions, Coupons, and Discounts               | Planned                       |
| 15  | Returns, Refunds, and Cancellations              | Planned                       |
| 16  | Notifications and Communication                  | Planned                       |
| 17  | Reports, Analytics, and Audit Logs               | Planned                       |
| 18  | Security, Testing, Deployment, and Maintenance   | Planned                       |
| 19  | Implementation Roadmap and Developer Guide       | Referenced across all modules |

## 3. Module Release Checklist

- [ ] Requirements and acceptance criteria reviewed
- [ ] Database migrations committed and reproducible from a clean DB
- [ ] Safe demo seed data verified
- [ ] Backend validation, authorization, and centralized error handling verified
- [ ] Frontend loading, empty, error, and success states verified across mobile/tablet/desktop
- [ ] Lint, typecheck, build, and automated tests passing
- [ ] Feature branch pushed and Pull Request opened into `main`
