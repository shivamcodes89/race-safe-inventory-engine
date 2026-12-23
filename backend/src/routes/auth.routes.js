const express = require('express');
const {
  currentUser,
  login,
  register,
  registerAdministrator,
} = require('../controllers/auth.controller');
const {
  authenticate,
  requireRole,
} = require('../middlewares/auth.middleware');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/admins', authenticate, requireRole('admin'), registerAdministrator);
router.get('/me', authenticate, currentUser);

module.exports = router;