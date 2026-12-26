const express = require('express');
const {
  adjust,
  get,
  history,
} = require('../controllers/inventory.controller');
const {
  authenticate,
  requireRole,
} = require('../middlewares/auth.middleware');

const router = express.Router();

router.use(authenticate, requireRole('admin'));
router.get('/:productId', get);
router.get('/:productId/movements', history);
router.post('/:productId/adjustments', adjust);

module.exports = router;