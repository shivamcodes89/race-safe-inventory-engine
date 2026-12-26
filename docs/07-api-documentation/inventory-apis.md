# Inventory API

All inventory administration routes require an administrator bearer token.
Stock quantities and adjustment deltas are returned as strings to preserve
the exact PostgreSQL `BIGINT` value.

## Read stock

`GET /api/inventory/{productId}`

Returns `{ "inventory": { "productId", "quantityOnHand",
"quantityReserved", "availableQuantity", "updatedAt" } }`.
`availableQuantity` is `quantityOnHand - quantityReserved`.

## Adjust stock

`POST /api/inventory/{productId}/adjustments`

```json
{ "delta": 12, "reason": "Receiving shipment" }
```

`delta` must be a non-zero safe integer; positive values add stock and negative
values remove it. `reason` is required (1-500 trimmed characters). The
inventory row is locked during the transaction. The adjustment and its
movement record commit together; stock cannot go below reserved quantity.
Success returns 201 with the updated `inventory` and recorded `movement`.
Missing inventory returns 404; an adjustment that would consume reserved stock
returns 409. Invalid input returns 400.

## Read stock movement history

`GET /api/inventory/{productId}/movements?limit=50&offset=0`

Returns `{ "movements": [...], "limit": 50, "offset": 0 }`, newest first.
`limit` defaults to 50 and is bounded from 1 to 100; `offset` defaults to 0
and is bounded from 0 to 100,000. Each immutable record contains the delta,
before/after quantities, reason, administrator ID, and timestamp.