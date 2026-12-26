# Product API

Product read routes are public and expose active products only. Product write
routes require an administrator bearer token. Product IDs are UUIDs.

## List active products

`GET /api/products`

Returns `{ "products": [...] }`, ordered by product name and ID. Each product
contains `id`, `sku`, `name`, `description`, `price`, `isActive`, timestamps,
and `inventory.availableQuantity`. Price and available stock are returned as
strings so PostgreSQL `NUMERIC` and `BIGINT` values are not rounded by JSON
clients. Available quantity is on-hand quantity minus reserved quantity;
reserved and on-hand totals are only exposed by administrator inventory APIs.

## Get an active product

`GET /api/products/{productId}`

Returns `{ "product": ... }`. Inactive and unknown products both return 404.

## Create a product

`POST /api/products` (administrator)

```json
{
  "sku": "MUG-01",
  "name": "Travel Mug",
  "description": "Insulated steel mug",
  "price": 19.95
}
```

SKU is trimmed, normalized to uppercase, and limited to 64 ASCII letters,
digits, periods, underscores, or hyphens. Name is required (1-200 characters),
description is optional (up to 2,000 characters), and price is a non-negative
number with at most two decimal places. The product and its initial zero-stock
inventory row are created atomically. Success returns 201 with `{ "product":
... }`; a duplicate SKU returns 409.

## Update product details

`PATCH /api/products/{productId}` (administrator)

Accepts one or more of `sku`, `name`, `description`, and `price` using the
create constraints. Unknown fields and an empty update are rejected with 400.
Only active products can be updated.

## Disable a product

`DELETE /api/products/{productId}` (administrator)

Soft-disables the product; it is omitted from public reads and retained for
inventory and future order history. Returns `{ "product": ... }`. Disabling is
not a stock adjustment and does not remove inventory.