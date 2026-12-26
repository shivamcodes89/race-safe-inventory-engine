# Inventory management

Each product has one inventory row with non-negative `quantity_on_hand` and
`quantity_reserved`; reserved quantity cannot exceed on-hand quantity.
Available stock is always calculated as:

```text
available = quantity_on_hand - quantity_reserved
```

Product creation creates an initial inventory row with zero on-hand and
reserved quantities in the same transaction. Do not write stock through
product metadata APIs.

An administrator stock adjustment locks the inventory row in a PostgreSQL
transaction, calculates the new on-hand quantity using integer arithmetic,
rejects any result below `quantity_reserved`, updates inventory, and inserts
the matching stock movement before committing. This prevents simultaneous
adjustments from losing updates and prevents an adjustment from removing stock
already committed to reservations.