const products = require('../repositories/product.repository');

function createHttpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

async function getProducts() {
  return products.listActive();
}

async function getProduct(id) {
  const product = await products.findById(id);
  if (!product) {
    throw createHttpError(404, 'Product not found');
  }
  return product;
}

async function createProduct(product) {
  return products.create(product);
}

async function updateProduct(id, product) {
  const updated = await products.update(id, product);
  if (!updated) {
    throw createHttpError(404, 'Active product not found');
  }
  return updated;
}

async function disableProduct(id) {
  const disabled = await products.disable(id);
  if (!disabled) {
    throw createHttpError(404, 'Active product not found');
  }
  return disabled;
}

module.exports = {
  createProduct,
  disableProduct,
  getProduct,
  getProducts,
  updateProduct,
};