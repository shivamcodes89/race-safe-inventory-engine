const { pool } = require('../config/database');
const { withTransaction } = require('../utils/transaction');

function productSelectFrom(table) {
  return `
    SELECT p.id, p.sku, p.name, p.description, p.price, p.is_active,
           p.created_at, p.updated_at,
           COALESCE(i.quantity_on_hand, 0)::text AS quantity_on_hand,
           COALESCE(i.quantity_reserved, 0)::text AS quantity_reserved,
           (COALESCE(i.quantity_on_hand, 0) -
            COALESCE(i.quantity_reserved, 0))::text AS available_quantity
    FROM ${table} p
    LEFT JOIN inventory i ON i.product_id = p.id
  `;
}

const productSelect = productSelectFrom('products');

function mapProduct(row) {
  const quantityOnHand = String(row.quantity_on_hand ?? '0');
  const quantityReserved = String(row.quantity_reserved ?? '0');

  return {
    id: row.id,
    sku: row.sku,
    name: row.name,
    description: row.description,
    price: String(row.price),
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    inventory: {
      availableQuantity: String(
        row.available_quantity ??
          (BigInt(quantityOnHand) - BigInt(quantityReserved)),
      ),
    },
  };
}

async function listActive() {
  const result = await pool.query(
    `${productSelect}
     WHERE p.is_active = TRUE
     ORDER BY p.name, p.id`,
  );
  return result.rows.map(mapProduct);
}

async function findById(id) {
  const result = await pool.query(
    `${productSelect}
     WHERE p.id = $1 AND p.is_active = TRUE`,
    [id],
  );
  return result.rows[0] ? mapProduct(result.rows[0]) : null;
}

async function create(product) {
  try {
    return await withTransaction(async (client) => {
      const result = await client.query(
        `INSERT INTO products (sku, name, description, price)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [product.sku, product.name, product.description, product.price],
      );
      const created = result.rows[0];
      const inventoryResult = await client.query(
        `INSERT INTO inventory (product_id)
         VALUES ($1)
         RETURNING product_id, quantity_on_hand, quantity_reserved`,
        [created.id],
      );

      return mapProduct({
        ...created,
        quantity_on_hand: inventoryResult.rows[0].quantity_on_hand,
        quantity_reserved: inventoryResult.rows[0].quantity_reserved,
      });
    });
  } catch (error) {
    if (error.code === '23505') {
      const conflict = new Error('A product with this SKU already exists');
      conflict.status = 409;
      throw conflict;
    }
    throw error;
  }
}

async function update(id, product) {
  const columns = {
    sku: 'sku',
    name: 'name',
    description: 'description',
    price: 'price',
  };
  const values = [];
  const assignments = Object.entries(product).map(([key, value]) => {
    values.push(value);
    return `${columns[key]} = $${values.length}`;
  });
  values.push(id);

  try {
    const result = await pool.query(
      `WITH updated AS (
         UPDATE products
         SET ${assignments.join(', ')}, updated_at = NOW()
         WHERE id = $${values.length} AND is_active = TRUE
         RETURNING *
       )
       ${productSelectFrom('updated')}`,
      values,
    );
    return result.rows[0] ? mapProduct(result.rows[0]) : null;
  } catch (error) {
    if (error.code === '23505') {
      const conflict = new Error('A product with this SKU already exists');
      conflict.status = 409;
      throw conflict;
    }
    throw error;
  }
}

async function disable(id) {
  const result = await pool.query(
    `WITH updated AS (
       UPDATE products
       SET is_active = FALSE, updated_at = NOW()
       WHERE id = $1 AND is_active = TRUE
       RETURNING *
     )
     ${productSelectFrom('updated')}`,
    [id],
  );
  return result.rows[0] ? mapProduct(result.rows[0]) : null;
}

module.exports = { create, disable, findById, listActive, update };