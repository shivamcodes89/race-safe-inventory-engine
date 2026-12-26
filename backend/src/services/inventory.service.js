const inventoryRepository = require('../repositories/inventory.repository');
const { withTransaction } = require('../utils/transaction');

const MAX_BIGINT = 9223372036854775807n;

function createHttpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

async function getInventory(productId) {
  const inventory = await inventoryRepository.getByProductId(productId);
  if (!inventory) {
    throw createHttpError(404, 'Inventory not found for product');
  }
  return inventory;
}

async function getMovementHistory(productId, limit, offset) {
  if (!(await inventoryRepository.productExists(productId))) {
    throw createHttpError(404, 'Product not found');
  }
  return inventoryRepository.listMovements(productId, limit, offset);
}

async function adjustInventory({ productId, delta, reason, adjustedBy }) {
  return withTransaction(async (client) => {
    const locked = await client.query(
      `SELECT product_id, quantity_on_hand, quantity_reserved
       FROM inventory
       WHERE product_id = $1
       FOR UPDATE`,
      [productId],
    );
    const current = locked.rows[0];
    if (!current) {
      throw createHttpError(404, 'Inventory not found for product');
    }

    const quantityBefore = BigInt(current.quantity_on_hand);
    const quantityReserved = BigInt(current.quantity_reserved);
    const quantityAfter = quantityBefore + BigInt(delta);
    if (quantityAfter < quantityReserved) {
      throw createHttpError(
        409,
        'Adjustment cannot reduce on-hand stock below reserved stock',
      );
    }
    if (quantityAfter > MAX_BIGINT) {
      throw createHttpError(400, 'Adjustment exceeds the supported quantity');
    }

    const updatedResult = await client.query(
      `UPDATE inventory
       SET quantity_on_hand = $2, updated_at = NOW()
       WHERE product_id = $1
       RETURNING product_id, quantity_on_hand, quantity_reserved, updated_at`,
      [productId, quantityAfter.toString()],
    );
    const movementResult = await client.query(
      `INSERT INTO stock_movements (
         product_id, delta, quantity_before, quantity_after, reason, adjusted_by
       )
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, product_id, delta, quantity_before, quantity_after,
                 reason, adjusted_by, created_at`,
      [
        productId,
        String(delta),
        quantityBefore.toString(),
        quantityAfter.toString(),
        reason,
        adjustedBy,
      ],
    );

    return {
      inventory: inventoryRepository.mapInventory(updatedResult.rows[0]),
      movement: inventoryRepository.mapMovement(movementResult.rows[0]),
    };
  });
}

module.exports = {
  adjustInventory,
  getInventory,
  getMovementHistory,
};