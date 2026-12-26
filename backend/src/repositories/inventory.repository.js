const { pool } = require('../config/database');

function mapInventory(row) {
  const quantityOnHand = String(row.quantity_on_hand);
  const quantityReserved = String(row.quantity_reserved);
  return {
    productId: row.product_id,
    quantityOnHand,
    quantityReserved,
    availableQuantity: String(BigInt(quantityOnHand) - BigInt(quantityReserved)),
    updatedAt: row.updated_at,
  };
}

function mapMovement(row) {
  return {
    id: row.id,
    productId: row.product_id,
    delta: String(row.delta),
    quantityBefore: String(row.quantity_before),
    quantityAfter: String(row.quantity_after),
    reason: row.reason,
    adjustedBy: row.adjusted_by,
    createdAt: row.created_at,
  };
}

async function getByProductId(productId) {
  const result = await pool.query(
    `SELECT product_id, quantity_on_hand, quantity_reserved, updated_at
     FROM inventory
     WHERE product_id = $1`,
    [productId],
  );
  return result.rows[0] ? mapInventory(result.rows[0]) : null;
}

async function productExists(productId) {
  const result = await pool.query(
    'SELECT id FROM products WHERE id = $1',
    [productId],
  );
  return result.rows.length > 0;
}

async function listMovements(productId, limit, offset) {
  const result = await pool.query(
    `SELECT id, product_id, delta, quantity_before, quantity_after,
            reason, adjusted_by, created_at
     FROM stock_movements
     WHERE product_id = $1
     ORDER BY created_at DESC, id DESC
     LIMIT $2 OFFSET $3`,
    [productId, limit, offset],
  );
  return result.rows.map(mapMovement);
}

module.exports = {
  getByProductId,
  listMovements,
  mapInventory,
  mapMovement,
  productExists,
};