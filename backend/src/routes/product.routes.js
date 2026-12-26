const express = require('express');
const {
  create,
  disable,
  get,
  list,
  update,
} = require('../controllers/product.controller');
const {
  authenticate,
  requireRole,
} = require('../middlewares/auth.middleware');

const router = express.Router();

router.get('/', list);
router.get('/:productId', get);
router.post('/', authenticate, requireRole('admin'), create);
router.patch('/:productId', authenticate, requireRole('admin'), update);
router.delete('/:productId', authenticate, requireRole('admin'), disable);

module.exports = router;