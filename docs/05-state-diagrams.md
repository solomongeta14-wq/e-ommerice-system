# Core Domain State Diagrams

## 1. Customer Order Lifecycle

```mermaid
stateDiagram-v2
    [*] --> PENDING_PAYMENT: Checkout created (stock reserved)
    PENDING_PAYMENT --> CONFIRMED: Payment verified or COD approved
    PENDING_PAYMENT --> EXPIRED: Payment timeout (release stock)
    PENDING_PAYMENT --> CANCELLED: Customer cancels before capture
    CONFIRMED --> PROCESSING: Sellers begin fulfillment
    PROCESSING --> PARTIALLY_SHIPPED: One or more seller orders shipped
    PROCESSING --> SHIPPED: All seller orders shipped
    PARTIALLY_SHIPPED --> SHIPPED: Remaining seller orders shipped
    SHIPPED --> DELIVERED: All shipments delivered
    DELIVERED --> COMPLETED: Return window closed
    CONFIRMED --> CANCELLED: Full order cancelled & refunded
```

## 2. Seller Order Fulfillment Lifecycle

```mermaid
stateDiagram-v2
    [*] --> PENDING: Split from parent Order
    PENDING --> CONFIRMED: Order confirmed
    CONFIRMED --> PACKING: Seller prepares items
    PACKING --> READY_FOR_PICKUP: Handover prepared
    READY_FOR_PICKUP --> IN_TRANSIT: Delivery staff picks up
    IN_TRANSIT --> DELIVERED: Proof of delivery recorded
    CONFIRMED --> CANCELLED: Seller/Admin cancellation
```

## 3. Payment Lifecycle

```mermaid
stateDiagram-v2
    [*] --> INITIATED: Idempotent payment created
    INITIATED --> PENDING_PROVIDER: Redirect/token issued
    PENDING_PROVIDER --> AUTHORIZED: Provider callback verified
    AUTHORIZED --> CAPTURED: Funds captured / settled
    PENDING_PROVIDER --> FAILED: Provider declined or error
    PENDING_PROVIDER --> EXPIRED: Attempt window elapsed
    CAPTURED --> PARTIALLY_REFUNDED: Partial refund settled
    CAPTURED --> REFUNDED: Full refund settled
```

## 4. Return & Refund Lifecycle

```mermaid
stateDiagram-v2
    [*] --> REQUESTED: Customer submits return with reason
    REQUESTED --> UNDER_REVIEW: Support/Seller reviews eligibility
    UNDER_REVIEW --> APPROVED: Return authorized
    UNDER_REVIEW --> REJECTED: Policy violation / expired window
    APPROVED --> ITEM_RETURNED: Courier/Seller confirms receipt
    ITEM_RETURNED --> REFUND_INITIATED: Idempotent refund triggered
    REFUND_INITIATED --> REFUNDED: Refund confirmed
```
