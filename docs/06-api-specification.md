# API Specification & Conventions

## 1. Base URL & Versioning

- Base prefix: `/api/v1`
- Content type: `application/json` (except `multipart/form-data` for file uploads in later modules)
- Correlation header: Every request accepts or generates `X-Request-Id` and echoes it on the response.

## 2. Standard Response & Error Envelopes

### Success Envelope

```json
{
  "success": true,
  "data": {},
  "meta": {
    "requestId": "req_01J...",
    "timestamp": "2026-12-02T18:00:00.000Z"
  }
}
```

### Error Envelope

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "One or more request fields failed validation.",
    "details": [
      {
        "field": "email",
        "message": "Invalid email address"
      }
    ]
  },
  "meta": {
    "requestId": "req_01J...",
    "timestamp": "2026-12-02T18:00:00.000Z"
  }
}
```

## 3. Standard Conventions

- **Validation**: Request `body`, `params`, and `query` are validated with shared Zod schemas on the server.
- **Pagination**: List endpoints accept `?page=1&limit=20` (server enforces `1 <= limit <= 100`).
- **Idempotency**: Retry-sensitive mutations (checkout, payment initiation, refunds) require `Idempotency-Key`.
- **Security**: Production responses never leak stack traces, database credentials, or internal SQL errors.

## 4. Module 01 Endpoints

### `GET /api/v1/health`

Verifies API process health and MySQL database connectivity via Prisma without exposing secrets.

**200 OK (Healthy)**

```json
{
  "success": true,
  "data": {
    "status": "ok",
    "service": "ecommerce-api",
    "version": "1.0.0",
    "environment": "development",
    "uptimeSeconds": 14.2,
    "database": {
      "status": "up",
      "latencyMs": 3
    }
  },
  "meta": {
    "requestId": "6e47c9d8-...",
    "timestamp": "2026-12-02T18:00:00.000Z"
  }
}
```

**503 Service Unavailable (Degraded / DB Down)**

```json
{
  "success": false,
  "error": {
    "code": "DATABASE_UNAVAILABLE",
    "message": "Database connectivity check failed."
  },
  "meta": {
    "requestId": "6e47c9d8-...",
    "timestamp": "2026-12-02T18:00:00.000Z"
  }
}
```

### `GET /api/v1/openapi.json` & `GET /api/v1/docs`

Serves the machine-readable OpenAPI 3.1 specification and interactive Swagger UI documentation.

## 5. Planned Module Endpoints (M02–M18)

| Module  | Prefix                                                                                             | Key Operations                                                    |
| :------ | :------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------- |
| M02     | `/api/v1/auth`, `/api/v1/users`                                                                    | Register, login, refresh, logout, email verification, RBAC        |
| M03     | `/api/v1/admin`                                                                                    | Platform settings, seller moderation, user governance, audit logs |
| M04     | `/api/v1/sellers`, `/api/v1/shops`                                                                 | Seller application, KYC, shop profile                             |
| M05     | `/api/v1/categories`, `/api/v1/brands`, `/api/v1/products`                                         | Catalog CRUD, variants, image metadata                            |
| M06     | `/api/v1/storefront`                                                                               | Faceted search, product details, shop storefront                  |
| M07     | `/api/v1/cart`, `/api/v1/wishlist`                                                                 | Persistent cart & wishlist                                        |
| M08     | `/api/v1/orders`, `/api/v1/seller/orders`                                                          | Checkout, multi-vendor splitting, order tracking                  |
| M09     | `/api/v1/payments`                                                                                 | Payment initialization, webhook verification, reconciliation      |
| M10     | `/api/v1/inventory`                                                                                | Stock reservations, movements, low-stock alerts                   |
| M11     | `/api/v1/deliveries`                                                                               | Courier assignments, milestones, proof of delivery                |
| M12–M17 | `/api/v1/profile`, `/reviews`, `/promotions`, `/returns`, `/notifications`, `/support`, `/reports` | Account, engagement, care, and analytics                          |
