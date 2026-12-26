const { z } = require('zod');
const {
  adjustInventory: applyAdjustment,
  getInventory: findInventory,
  getMovementHistory: listMovements,
} = require('../services/inventory.service');

const productIdSchema = z.string().uuid();
const adjustmentSchema = z
  .object({
    delta: z.number().int().safe().refine((delta) => delta !== 0),
    reason: z.string().trim().min(1).max(500),
  })
  .strict();
const movementQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).max(100000).default(0),
});

function parse(schema, value, message) {
  const result = schema.safeParse(value);
  if (!result.success) {
    const error = new Error(message);
    error.status = 400;
    throw error;
  }
  return result.data;
}

async function get(req, res) {
  const productId = parse(
    productIdSchema,
    req.params.productId,
    'Invalid product ID',
  );
  const inventory = await findInventory(productId);
  return res.status(200).json({ inventory });
}

async function adjust(req, res) {
  const productId = parse(
    productIdSchema,
    req.params.productId,
    'Invalid product ID',
  );
  const adjustment = parse(
    adjustmentSchema,
    req.body,
    'Invalid inventory adjustment',
  );
  const result = await applyAdjustment({
    productId,
    ...adjustment,
    adjustedBy: req.user.id,
  });
  return res.status(201).json(result);
}

async function history(req, res) {
  const productId = parse(
    productIdSchema,
    req.params.productId,
    'Invalid product ID',
  );
  const { limit, offset } = parse(
    movementQuerySchema,
    req.query,
    'Invalid movement history query',
  );
  const movements = await listMovements(productId, limit, offset);
  return res.status(200).json({ movements, limit, offset });
}

module.exports = { adjust, get, history };