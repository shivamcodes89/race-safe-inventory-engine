# Inventory movement rules

- Every manual adjustment is represented by an immutable `stock_movements`
  row with its signed delta, on-hand quantity before and after the change,
  reason, administrator, and creation time.
- Movement insertion and the corresponding inventory update are one database
  transaction; neither is visible without the other.
- The movement must satisfy `quantity_after - quantity_before = delta`.
- Adjustments cannot be zero and cannot reduce on-hand quantity below the
  quantity reserved for customers.
- Product disabling does not delete inventory or movement history.
- Reservation, cancellation, and expiry movements will be added with those
  lifecycle features; this API currently records administrator adjustments.