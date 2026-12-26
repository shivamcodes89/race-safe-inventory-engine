const { z } = require('zod');
const {
  createProduct: addProduct,
  disableProduct: disableProductById,
  getProduct: findProduct,
  getProducts: listProducts,
  updateProduct: updateProductById,
} = require('../services/product.service');

const productIdSchema = z.string().uuid();
const productFields = {
  sku: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .transform((sku) => sku.toUpperCase())
    .refine((sku) => /^[A-Z0-9][A-Z0-9._-]*$/.test(sku)),
  name: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000),
  price: z
    .number()
    .finite()
    .min(0)
    .max(9999999999.99)
    .refine((price) => Math.abs(price * 100 - Math.round(price * 100)) < 1e-7),
};
const createProductSchema = z
  .object({
    sku: productFields.sku,
    name: productFields.name,
    description: productFields.description.default(''),
    price: productFields.price,
  })
  .strict();
const updateProductSchema = z
  .object(productFields)
  .partial()
  .strict()
  .refine((product) => Object.keys(product).length > 0);

function parse(schema, value, message) {
  const result = schema.safeParse(value);
  if (!result.success) {
    const error = new Error(message);
    error.status = 400;
    throw error;
  }
  return result.data;
}

function parseProductId(value) {
  return parse(productIdSchema, value, 'Invalid product ID');
}

async function list(req, res) {
  const products = await listProducts();
  return res.status(200).json({ products });
}

async function get(req, res) {
  const product = await findProduct(parseProductId(req.params.productId));
  return res.status(200).json({ product });
}

async function create(req, res) {
  const product = parse(createProductSchema, req.body, 'Invalid product data');
  const created = await addProduct(product);
  return res.status(201).json({ product: created });
}

async function update(req, res) {
  const id = parseProductId(req.params.productId);
  const product = parse(updateProductSchema, req.body, 'Invalid product data');
  const updated = await updateProductById(id, product);
  return res.status(200).json({ product: updated });
}

async function disable(req, res) {
  const product = await disableProductById(
    parseProductId(req.params.productId),
  );
  return res.status(200).json({ product });
}

module.exports = { create, disable, get, list, update };