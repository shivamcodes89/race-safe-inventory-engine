CREATE TABLE stock_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id),
  delta BIGINT NOT NULL CHECK (delta <> 0),
  quantity_before BIGINT NOT NULL CHECK (quantity_before >= 0),
  quantity_after BIGINT NOT NULL CHECK (quantity_after >= 0),
  reason TEXT NOT NULL CHECK (CHAR_LENGTH(BTRIM(reason)) BETWEEN 1 AND 500),
  adjusted_by UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (quantity_after - quantity_before = delta)
);

CREATE INDEX stock_movements_product_created_idx
  ON stock_movements (product_id, created_at DESC, id DESC);
